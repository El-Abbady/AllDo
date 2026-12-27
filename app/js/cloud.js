// cloud.js: sign in and sync with Supabase using plain fetch (no extra library).
// Works offline: changes are saved on this device and merged into the cloud copy when the connection returns.

const CL = { rev: 0, base: null, status: 'idle', msg: '', busy: false, timer: null, started: false, deferred: false };
const clone = x => JSON.parse(JSON.stringify(x));
const syncKey = uid => KEY + ':sync:' + uid;

/* ---- talking to the server ---- */
async function authReq(path, body, token) {
  const c = cloudCfg();
  const r = await fetch(c.url + '/auth/v1' + path, { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.msg || j.error_description || j.message || 'Request failed'), { status: r.status });
  return j;
}
function storeSession(j) {
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } };
  localStorage.setItem(SESSION_KEY, JSON.stringify(s)); return s;
}
async function freshToken() {
  let s = sessionGet(); if (!s) throw Object.assign(new Error('Signed out'), { status: 401 });
  if (s.expires_at - Date.now() / 1000 < 60) {
    try { s = storeSession(await authReq('/token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
    catch (e) { if (e.status && e.status < 500) expireSession(); throw e; }
  }
  return s.access_token;
}
async function rest(method, query, body) {
  const c = cloudCfg();
  const r = await fetch(c.url + '/rest/v1/user_data' + query, { method, headers: { apikey: c.key, Authorization: 'Bearer ' + await freshToken(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw Object.assign(new Error('Server error ' + r.status), { status: r.status });
  return r.json();
}

/* ---- sync ---- */
function rawLocalSave() { try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {} }
function adopt(data, rev, replaceLocal) {
  CL.base = clone(data); CL.rev = rev;
  const s = sessionGet(); if (s) try { localStorage.setItem(syncKey(s.user.id), JSON.stringify({ base: CL.base, rev })); } catch (e) {}
  if (replaceLocal && !mSame(S, data)) { S = clone(data); normalize(); rawLocalSave(); softRender(); }
}
async function syncNow() {
  const sess = sessionGet(); if (!cloudOn() || !sess || CL.busy) return;
  CL.busy = true; setStatus('syncing');
  try {
    const uid = sess.user.id;
    for (let i = 0; i < 4; i++) {
      const row = (await rest('GET', `?user_id=eq.${uid}&select=data,rev`))[0];
      if (!row) { const o = await rest('POST', '', { user_id: uid, data: S, rev: 1 }); adopt(o[0].data, 1, false); break; }   // first upload
      if (CL.base === null) { try { localStorage.setItem(KEY + '-legacy-backup', localStorage.getItem(KEY) || ''); localStorage.removeItem(KEY); } catch (e) {} adopt(row.data, row.rev, true); break; }  // new device: take the cloud copy
      const dirty = !mSame(S, CL.base);
      if (row.rev === CL.rev && !dirty) break;
      const next = row.rev === CL.rev ? S : merge3(CL.base, clone(S), row.data);
      if (mSame(next, row.data)) { adopt(row.data, row.rev, true); break; }
      const o = await rest('PATCH', `?user_id=eq.${uid}&rev=eq.${row.rev}`, { data: next, rev: row.rev + 1 });
      if (o.length) { adopt(o[0].data, o[0].rev, true); break; }       // empty answer: someone saved first, so loop and merge again
    }
    setStatus('synced');
  } catch (e) { setStatus(!e.status ? 'offline' : 'error', e.message); }
  CL.busy = false;
}
function cloudChanged() { if (!cloudOn() || !sessionGet()) return; clearTimeout(CL.timer); CL.timer = setTimeout(syncNow, 1500); }
/* A change that arrives from another device must not wipe what you are typing: wait until the box is empty or you leave it. */
function userBusy() { const a = document.activeElement; return !!habitDrawer || !!(a && ['INPUT', 'TEXTAREA'].includes(a.tagName) && a.value && a.id !== 'authEmail'); }
function softRender() { if (userBusy()) CL.deferred = true; else render(); }
function flushDeferred() { if (CL.deferred && !userBusy()) { CL.deferred = false; render(); } }
document.addEventListener('focusout', () => setTimeout(flushDeferred, 0));

/* ---- status, account, sign out ---- */
const STATUS = { synced: 'Synced', syncing: 'Syncing…', offline: 'Offline. Changes are saved on this device', error: 'Sync problem', idle: '' };
function statusText() { return STATUS[CL.status] || ''; }
function setStatus(s, msg) { CL.status = s; CL.msg = msg || ''; paintStatus(); }
function paintStatus() {
  const el = document.getElementById('syncStat'); if (!el) return;
  el.hidden = !cloudOn() || !sessionGet(); el.className = 'sync ' + CL.status;
  el.innerHTML = `<i></i><span>${esc(statusText())}</span>`; el.title = CL.msg || statusText(); el.setAttribute('aria-label', statusText());
  const a = document.getElementById('acctStat'); if (a) a.textContent = statusText();
}
function accountBlock() {
  const s = sessionGet(); if (!s) return '';
  return `<div style="padding:.875rem;background:var(--sf2);border-radius:.75rem;display:grid;gap:.5rem">
    <b>Account</b><small>Signed in as ${esc(s.user.email)}</small><small id="acctStat">${esc(statusText())}</small>
    <div class="row" style="flex-wrap:wrap"><button class="pri" data-act="syncNow">Sync Now</button><button class="danger" data-act="signOut">${armed === 'signout' ? 'Tap Again to Sign Out' : 'Sign Out'}</button></div></div>`;
}
function expireSession() { localStorage.removeItem(SESSION_KEY); showAuth('Your session ended. Please sign in again.'); }
async function signOut() {
  if (CL.base !== null && !mSame(S, CL.base)) await syncNow();
  if (CL.base !== null && !mSame(S, CL.base) && armed !== 'signout') {
    armed = 'signout'; setTimeout(() => { if (armed === 'signout') { armed = null; render(); } }, 5000);
    toast('Changes on this device are not synced yet and would be lost. Tap again to sign out anyway.'); render(); return;
  }
  armed = null; const s = sessionGet();
  if (s) { try { await authReq('/logout', {}, s.access_token); } catch (e) {} localStorage.removeItem(SESSION_KEY); localStorage.removeItem(KEY + ':' + s.user.id); localStorage.removeItem(syncKey(s.user.id)); }
  S = {}; normalize(); CL.base = null; CL.rev = 0; habitDrawer = false; showSettings = false;
  paintStatus(); render(); showAuth();
}

/* ---- start up and login ---- */
function loadMeta() { const s = sessionGet(); if (!s) return; try { const m = JSON.parse(localStorage.getItem(syncKey(s.user.id))); CL.base = m ? m.base : null; CL.rev = m ? m.rev : 0; } catch (e) {} }
function startTimers() {
  if (CL.started) return; CL.started = true;
  setInterval(() => { syncNow(); flushDeferred(); }, 45000);
  window.addEventListener('online', () => syncNow()); window.addEventListener('focus', () => syncNow());
}
async function onLogin() {                      // the session was just stored
  const s = sessionGet(); loadMeta();
  const cached = localStorage.getItem(KEY + ':' + s.user.id), legacy = localStorage.getItem(KEY);
  try { S = JSON.parse(cached || legacy || '{}'); } catch (e) { S = {}; }   // data from before accounts existed is uploaded only if the account is still empty
  normalize(); hideAuth(); paintStatus(); render(); startTimers(); await syncNow();
}
function cloudStart() {
  if (!cloudOn()) { if (sessionGet()) toast('Online sync is off because js/config.js is empty. Paste your URL and key back in.'); return; }   // safety net after an update
  if (!sessionGet()) { showAuth(); return; }
  loadMeta(); paintStatus(); startTimers(); syncNow();
}
