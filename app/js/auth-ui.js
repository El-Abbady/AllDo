// auth-ui.js: the sign in / create account screen. Passwords go straight to the server over HTTPS and are never stored here.

const AUTH = { mode: 'in', busy: false, err: '', ok: '', diag: false };
const AUTH_ERR = [[/invalid api key|no api key|apikey/i, 'Supabase does not accept the key in js/config.js. See the notes above.'], [/invalid login/i, 'The email or password is not correct.'], [/already registered|already been registered/i, 'An account with this email already exists. Choose Sign in instead.'], [/email not confirmed/i, 'Please confirm your email first. Check your inbox for the link.'], [/password.*(short|least|weak)|weak/i, 'Choose a stronger password with at least 8 characters.'], [/rate limit|too many/i, 'Too many attempts. Please wait a minute and try again.']];

function showAuth(msg) { AUTH.err = ''; AUTH.ok = msg || ''; paintAuth(); const a = document.getElementById('auth'); if (a) a.hidden = false; }
function hideAuth() { const a = document.getElementById('auth'); if (a) a.hidden = true; }
function paintAuth() {
  const a = document.getElementById('auth'); if (!a) return;
  const up = AUTH.mode === 'up';
  a.innerHTML = `<div class="auth-card">
    <div class="row" style="justify-content:space-between"><div class="row" style="gap:.75rem"><svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor"/><path d="M9.5 23L16 9l6.5 14" fill="none" stroke="var(--actx)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.5 18l2.2 2 4.8-4.5" fill="none" stroke="var(--actx)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg><b style="font-size:1.125rem">AllDo</b></div>${themeSwitchHtml()}</div>
    <div><h1>${up ? 'Create your account' : 'Sign in'}</h1><small>Your habits and to-dos, the same on every device. Only you can see your data.</small></div>
    ${configNotice()}${AUTH.err ? `<div class="auth-msg err" role="alert">${esc(AUTH.err)}</div>` : ''}${AUTH.ok ? `<div class="auth-msg ok" role="status">${esc(AUTH.ok)}</div>` : ''}
    <form id="authForm" class="auth-form" novalidate>
      <label>Email<input id="authEmail" type="email" autocomplete="username" required></label>
      <label>Password<span class="auth-pw"><input id="authPw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="8" required><button type="button" data-auth="show" aria-label="Show password">Show</button></span></label>
      ${up ? '<small>At least 8 characters. A long phrase is best.</small>' : ''}
      <button class="pri" type="submit" ${AUTH.busy ? 'disabled' : ''}>${AUTH.busy ? 'Please wait…' : up ? 'Create Account' : 'Sign In'}</button>
    </form>
    <div class="row" style="justify-content:center"><small>${up ? 'Already have an account?' : 'New here?'}</small><button type="button" data-auth="mode" style="min-height:1.75rem;border:0;background:none;box-shadow:none;color:var(--at)">${up ? 'Sign in' : 'Create an account'}</button></div>
    <div class="row" style="justify-content:center"><button type="button" data-auth="check" style="min-height:1.75rem;border:0;background:none;box-shadow:none;color:var(--mu);font-size:.8125rem">Check connection</button></div>
  </div>`;
  const e = document.getElementById('authEmail'); if (e) { if (AUTH.email) e.value = AUTH.email; e.focus(); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-auth]'); if (!b) return;
  const em = document.getElementById('authEmail'); if (em) AUTH.email = em.value;
  if (b.dataset.auth === 'theme') { setTheme(b.dataset.th); document.querySelectorAll('#auth .theme-sw button').forEach(x => x.classList.toggle('on', x.dataset.th === b.dataset.th)); return; }
  if (b.dataset.auth === 'mode') { AUTH.mode = AUTH.mode === 'in' ? 'up' : 'in'; AUTH.err = AUTH.ok = ''; paintAuth(); }
  else if (b.dataset.auth === 'check') checkConnection();
  else if (b.dataset.auth === 'show') { const p = document.getElementById('authPw'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'authForm') return; e.preventDefault();
  const email = document.getElementById('authEmail').value.trim(), pw = document.getElementById('authPw').value;
  AUTH.email = email;
  if (!/^\S+@\S+\.\S+$/.test(email)) { AUTH.err = 'Enter a valid email address.'; AUTH.ok = ''; paintAuth(); return; }
  if (pw.length < 8) { AUTH.err = 'The password needs at least 8 characters.'; AUTH.ok = ''; paintAuth(); return; }
  AUTH.busy = true; AUTH.err = AUTH.ok = ''; paintAuth();
  try {
    const j = await authReq(AUTH.mode === 'up' ? '/signup' : '/token?grant_type=password', { email, password: pw });
    AUTH.busy = false;
    if (!j.access_token) { AUTH.mode = 'in'; AUTH.ok = 'Account created. Check your email to confirm it, then sign in.'; paintAuth(); return; }
    storeSession(j); await onLogin();
  } catch (err) {
    AUTH.busy = false; AUTH.diag = !!(err.status && /api key/i.test(err.message));
    AUTH.err = !err.status ? 'Cannot reach the server. Check your internet connection.' : (AUTH_ERR.find(([re]) => re.test(err.message)) || [0, err.message])[1];
    paintAuth();
  }
});

/* Notes shown above the form when js/config.js looks wrong, plus the server and key it is really using. */
function configNotice() {
  const probs = configProblems(), i = keyInfo();
  const list = probs.length ? `<div class="auth-msg err" role="alert"><b>Check js/config.js</b>${probs.map(p => `<div>${esc(p)}</div>`).join('')}</div>` : '';
  const diag = AUTH.diag ? `<small>Server: ${esc(i.host || 'none')}. Key: ${esc(i.shown)}, ${i.len} characters, type ${esc(i.kind)}${i.role ? ' (' + esc(i.role) + ')' : ''}.</small>` : '';
  return list + diag;
}
/* Asks the server whether it accepts the URL and key, before any password is involved. */
async function checkConnection() {
  const c = cloudCfg(); AUTH.err = AUTH.ok = ''; AUTH.diag = true;
  try {
    const r = await fetch(c.url + '/auth/v1/settings', { headers: { apikey: c.key } }), j = await r.json().catch(() => ({}));
    if (r.ok) AUTH.ok = 'Connected. The server accepts your URL and key. If sign in still fails, check your email and password.';
    else AUTH.err = (j.message || j.msg || j.error_description || 'The server answered with status ' + r.status) + (/api key/i.test(j.message || '') ? ' The key in js/config.js is wrong.' : '');
  } catch (e) { AUTH.err = 'Cannot reach ' + (c.url || 'the server') + '. Check the URL and your internet connection.'; }
  paintAuth();
}

/* Three small color buttons, so the theme can be chosen before signing in. The choice is kept on this device. */
function themeSwitchHtml() {
  const cur = themeNow();
  return `<div class="theme-sw" role="group" aria-label="Color theme">${[['indigo', 'Indigo'], ['blue', 'Cobalt'], ['palladian', 'Palladian']].map(([k, n]) => `<button type="button" data-auth="theme" data-th="${k}" class="${k === cur ? 'on' : ''}" title="${n}" aria-label="${n} theme"><i class="swatch sw-${k}"></i></button>`).join('')}</div>`;
}
