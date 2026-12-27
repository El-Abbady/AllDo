// focus.js: Focus timer: state, dial, sidebar mini player and the logging of sessions.

const T = { len: 25, left: 1500, end: 0, run: false, target: '' };
const remain = () => Math.max(0, Math.round((T.end - Date.now()) / 1000));
function startFocusOn(id, dur) {
  T.target = id;
  if (dur) { T.len = dur; T.left = dur * 60; }
  T.run = true;
  T.end = Date.now() + T.left * 1000;
  view = 'today'; tv = 'list';
  const o = itemOf(id);
  toast('Focusing on ' + (o ? (o.name || o.text) : 'task'));
}
function renderMiniFocus() {
  const box = $('#miniFoc'); if (!box) return;
  const started = T.left < T.len * 60;
  if (!T.run && !started) { box.innerHTML = ''; return; }
  const o = S.habits.find(x => x.id === T.target) || S.todos.find(x => x.id === T.target);
  const name = o ? (o.name || o.text) : 'Free focus';
  const icon = T.run
    ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'
    : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  box.innerHTML = `<div class="mini-foc">
    <div class="mf-top">
      <span class="mf-time" id="mfTime">${fmt(T.left)}</span>
      <button class="mf-btn" data-act="${T.run ? 'tpause' : 'tstart'}" aria-label="${T.run ? 'Pause' : 'Resume'}">${icon}</button>
    </div>
    <div class="mf-name" title="${esc(name)}">${esc(name)}</div>
  </div>`;
}
function logFocus(sec) {
  const m = Math.round(sec / 60); if (m < 1) return;
  const o = S.habits.find(x => x.id === T.target) || S.todos.find(x => x.id === T.target);
  S.focus.push({ d: TODAY(), m, t: T.target, name: o ? (o.name || o.text) : 'Free focus' }); save();
}
const dialParts = () => T.left >= 60 ? [Math.ceil(T.left / 60), 'min'] : [T.left, 'sec'];
const dialCur = () => Math.min(23, Math.floor((1 - T.left / (T.len * 60)) * 24));
function paintFocus() {
  const mf = $('#mfTime'); if (mf) mf.textContent = fmt(T.left);
  const a = $('#tmr'); if (!a) return;
  const [n, u] = dialParts(), cur = dialCur();
  a.textContent = n; $('#tunit').textContent = u; $('#tsec').textContent = fmt(T.left);
  document.querySelectorAll('.dial line').forEach((l, i) => l.setAttribute('class', i < cur ? 'el' : i === cur ? 'cu' : ''));
}
function focusCard() {
  const mins = S.focus.filter(f => f.d === TODAY()).reduce((a, f) => a + f.m, 0);
  const o = S.habits.find(x => x.id === T.target) || S.todos.find(x => x.id === T.target), name = o ? (o.name || o.text) : 'Free focus';
  const targetOpts = [{ v: '', l: 'Free focus' }, ...S.habits.map(h => ({ v: h.id, l: h.name })), ...S.todos.filter(x => !x.done).map(x => ({ v: x.id, l: x.text }))];
  const started = T.left < T.len * 60, cur = dialCur(), [n, u] = dialParts();
  const ticks = [...Array(24)].map((_, i) => `<line x1="0" y1="-78" x2="0" y2="-66" transform="rotate(${i * 15})" class="${i < cur ? 'el' : i === cur ? 'cu' : ''}"/>`).join('');
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const play = ic('<path d="M8 5v14l11-7z"/>'), pause = ic('<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'), dots = ic('<circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/>');
  const lenOpts = [5, 15, 25, 50].map(m => ({ v: m, l: m + ' min' }));
  return `<div class="card focus" style="padding:1rem"><div class="sec-hdr" style="margin-bottom:.25rem"><h2>Focus</h2><small>${mins}m today</small></div><div class="dial"><svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="92"/>${ticks}</svg><div class="ctr" role="timer"><div><b id="tmr">${n}</b> <span id="tunit">${u}</span></div><small id="tsec">${fmt(T.left)}</small></div></div>
  <p class="fname" title="${esc(name)}">${esc(name)}</p>
  <div class="fctl"><button class="fpb" data-act="${T.run ? 'tpause' : 'tstart'}" aria-label="${T.run ? 'Pause focus' : started ? 'Resume focus' : 'Start focus'}">${T.run ? pause : play}</button><button class="fmore" data-act="tmore" aria-expanded="${!!T.more}" aria-label="More options">${dots}</button></div>
  ${T.more ? `<div class="fmenu">
    <div style="display:grid;gap:.3rem;font-size:.8125rem;color:var(--mu)"><span>Focus on</span>${customSelect('ttarget', T.target, targetOpts)}</div>
    <div style="display:grid;gap:.3rem;font-size:.8125rem;color:var(--mu)"><span>Length</span>${customSelect('tlen', T.len, lenOpts, T.run || started)}</div>
    <div class="row" style="margin-top:.25rem"><button class="grow" data-act="tstop">Stop & Log</button><button data-act="treset">Reset</button></div>
  </div>` : ''}
  </div>`;
}
setInterval(() => {
  if (!T.run) return; T.left = remain();
  paintFocus();
  if (T.left === 0) { T.run = false; logFocus(T.len * 60); toast('Focus session done: ' + T.len + ' minutes logged'); try { window.desktop && window.desktop.notify('Focus session done', T.len + ' minutes logged'); } catch (e) {} T.left = T.len * 60; render(); }
}, 500);
