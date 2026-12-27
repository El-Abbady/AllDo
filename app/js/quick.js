// quick.js: adds a to-do from one typed sentence. Used by Ctrl+K and by the global shortcut window.

function quickAdd(raw) {
  if (cloudOn() && !sessionGet()) { toast('Sign in first'); return false; }
  const p = parseQuick(raw, new Date(), S.lists.map(l => l.name));
  if (!p.text) { toast('Type what you want to do'); return false; }
  let list = 'q';
  if (p.listName) {
    let l = S.lists.find(x => x.name.toLowerCase() === p.listName.toLowerCase());
    if (!l) { l = { id: uid(), name: p.listName }; S.lists.push(l); }
    list = l.id;
  }
  const x = { id: uid(), text: p.text, done: false, list };
  if (p.dueDate) x.dueDate = p.dueDate;
  if (p.timeAt) x.timeAt = p.timeAt;
  if (p.dur) x.dur = p.dur;
  S.todos.unshift(x); save(); render();
  const when = describeQuick(raw);
  toast('Added: ' + p.text + (when ? ' (' + when + ')' : ''));
  return true;
}

/* Desktop app: the small window opened by the global shortcut sends its text here. */
if (window.desktop && window.desktop.onQuickAdd) {
  window.desktop.onQuickAdd(text => { if (quickAdd(text)) { try { window.desktop.notify('Added to AllDo', parseQuick(text).text); } catch (e) {} } });
}
