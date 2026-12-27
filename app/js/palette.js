// palette.js: Ctrl+K (Cmd+K on Mac). Type to add a to-do, search, or run a command.
//   "call Sara tomorrow 6pm #Work"  adds a to-do      "+text" always adds      ">text" shows commands only

const PAL = { open: false, q: '', i: 0, items: [] };

function palCommands() {
  const t = TODAY();
  const go = (v, label) => [label, () => { view = v; tv = 'list'; }, ''];
  const c = [
    go('today', 'Go to Today'), ['Go to Timeline', () => { view = 'today'; tv = 'time'; }, ''], go('habits', 'Go to Habits'), go('calendar', 'Go to Calendar'), go('alarm', 'Go to Alarm'),
    ['Plan My Day', () => planDay(), 'places tasks in free time'],
    [T.run ? 'Pause focus timer' : 'Start focus timer', () => { if (T.run) { T.left = remain(); T.run = false; } else { T.run = true; T.end = Date.now() + T.left * 1000; } }, ''],
    [S.bad[t] ? 'End Bad Day Mode' : 'Start Bad Day Mode', () => { if (S.bad[t]) delete S.bad[t]; else S.bad[t] = 1; }, ''],
    ['New habit', () => { view = 'habits'; NH = []; HD = { name: '', items: '', after: '', dur: 30, rem: '', kind: 'good' }; habitDrawer = true; }, ''],
    go('birthdays', 'Go to Birthdays'), go('subscriptions', 'Go to Subscriptions'), go('settings', 'Go to Settings'),
    ['Export Backup', () => exportData(), ''],
    ['Theme: Indigo', () => setTheme('indigo'), ''], ['Theme: Cobalt', () => setTheme('blue'), ''], ['Theme: Palladian', () => setTheme('palladian'), '']
  ];
  if (cloudOn() && sessionGet()) c.push(['Sync now', () => syncNow(), '']);
  return c.map(([label, run, hint]) => ({ label, run, hint }));
}

function palItems(q) {
  const raw = q.trim(), force = raw[0] === '+' ? 'add' : raw[0] === '>' ? 'cmd' : '', text = (force ? raw.slice(1) : raw).trim();
  const w = text.toLowerCase().split(/\s+/).filter(Boolean), match = s => w.every(x => s.toLowerCase().includes(x));
  const cmds = palCommands().filter(c => !w.length || match(c.label));
  const add = text && force !== 'cmd' ? [{ label: 'Add to-do: ' + text, hint: describeQuick(text), run: () => quickAdd(text) }] : [];
  if (!text) return force === 'add' ? [] : cmds;
  if (force === 'add') return add;
  if (force === 'cmd') return cmds;
  const tasks = S.todos.filter(x => !x.done && match(x.text)).slice(0, 4).map(x => ({ label: 'Complete: ' + x.text, hint: 'to-do', run: () => { x.done = true; x.doneAt = TODAY(); } }));
  const habs = S.habits.filter(h => match(h.name)).slice(0, 3).map(h => ({ label: 'Open habit: ' + h.name, hint: 'Habits', run: () => { view = 'habits'; sel = h.id; } }));
  const cmdFirst = cmds.some(c => c.label.toLowerCase().split(/\s+/).some(word => word.startsWith(w[0])));   // every typed word matches a command, and the first one starts a word in it
  return cmdFirst ? [...cmds, ...tasks, ...habs, ...add] : [...add, ...cmds, ...tasks, ...habs];
}

function palPaint() {
  const box = document.getElementById('palList'); if (!box) return;
  PAL.items = palItems(PAL.q); PAL.i = Math.min(PAL.i, Math.max(0, PAL.items.length - 1));
  box.innerHTML = PAL.items.map((it, n) => `<button class="pal-item ${n === PAL.i ? 'on' : ''}" role="option" aria-selected="${n === PAL.i}" data-pal="${n}"><span>${esc(it.label)}</span><small>${esc(it.hint || '')}</small></button>`).join('') || '<p class="empty" style="padding:.75rem 1rem">Nothing found.</p>';
  const on = box.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function openPalette() {
  const p = document.getElementById('palette'); if (!p) return;
  if (cloudOn() && !sessionGet()) return;
  PAL.open = true; PAL.q = ''; PAL.i = 0; p.hidden = false;
  p.innerHTML = `<div class="pal-box" role="dialog" aria-label="Quick add and search"><input id="palIn" placeholder="Add a to-do or run a command. Try: call Sara tomorrow 6pm #Work" autocomplete="off" aria-controls="palList"><div id="palList" role="listbox"></div><div class="pal-foot"><small>Enter to run. Esc to close. Start with + to add, or > for commands.${window.desktop ? ' Anywhere on your computer: ' + (navigator.platform.includes('Mac') ? 'Cmd+Shift+Space' : 'Ctrl+Shift+Space') + '.' : ''}</small></div></div>`;
  palPaint(); document.getElementById('palIn').focus();
}
function closePalette() { PAL.open = false; const p = document.getElementById('palette'); if (p) { p.hidden = true; p.innerHTML = ''; } }
function palRun(n) { const it = PAL.items[n]; if (!it) return; closePalette(); it.run(); save(); render(); }

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); PAL.open ? closePalette() : openPalette(); return; }
  if (!PAL.open) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePalette(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = PAL.items.length; if (n) { PAL.i = (PAL.i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; palPaint(); } }
  else if (e.key === 'Enter' && e.target.id === 'palIn') { e.preventDefault(); palRun(PAL.i); }
}, true);
document.addEventListener('input', e => { if (e.target.id === 'palIn') { PAL.q = e.target.value; PAL.i = 0; palPaint(); } });
document.addEventListener('click', e => {
  if (e.target.closest('[data-pal-open]')) { openPalette(); return; }
  const it = e.target.closest('[data-pal]'); if (it) { palRun(+it.dataset.pal); return; }
  if (PAL.open && e.target.id === 'palette') closePalette();
});
const palKeyEl = document.getElementById('palKey'); if (palKeyEl) palKeyEl.textContent = navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K';
