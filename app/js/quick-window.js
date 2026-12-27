// quick-window.js: behaviour of the quick add window (quick.html). It only types and previews;
// the main window does the saving, so there is only ever one copy of your data.

const q = document.getElementById('q'), hint = document.getElementById('hint');
const idle = 'Enter to add. Esc to cancel.';

/* Use the same color theme as the main window (best effort). */
try {
  const base = 'daily-todo-habits-v2';
  const key = Object.keys(localStorage).find(k => k === base || (k.startsWith(base + ':') && !k.startsWith(base + ':sync:')));
  const t = key && JSON.parse(localStorage.getItem(key)).theme;
  if (t) document.documentElement.dataset.theme = t;
} catch (e) {}

function showHint() {
  const d = describeQuick(q.value);
  hint.textContent = q.value.trim() ? (d ? 'Will be added: ' + d : 'Enter to add') : idle;
  hint.className = d ? 'ok' : '';
}
q.addEventListener('input', showHint);
document.getElementById('f').addEventListener('submit', e => {
  e.preventDefault();
  const text = q.value.trim(); if (!text) return;
  if (window.desktop) window.desktop.quickSubmit(text);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && window.desktop) window.desktop.quickClose(); });
if (window.desktop && window.desktop.onQuickReset) window.desktop.onQuickReset(() => { q.value = ''; showHint(); q.focus(); });
q.focus();
