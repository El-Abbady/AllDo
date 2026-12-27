// main.js: Start up: render, habit reminders. Loads last.

function render() {
  const prevScroll = {};
  document.querySelectorAll('.hscroll[data-hscroll]').forEach(el => { prevScroll[el.dataset.hscroll] = el.scrollLeft; });

  document.documentElement.dataset.theme = themeNow();
  document.body.classList.toggle('nav-mini', !!S.navMini);
  $('#app').innerHTML = view === 'today' ? vToday() : view === 'habits' ? vHabits() : view === 'birthdays' ? vBirthdays() : view === 'subscriptions' ? vSubs() : view === 'settings' ? vSettings() : view === 'alarm' ? vAlarm() : vCalendar();

  document.querySelectorAll('.hscroll[data-hscroll]').forEach(el => {
    const k = el.dataset.hscroll;
    el.scrollLeft = prevScroll[k] !== undefined ? prevScroll[k] : el.scrollWidth;
  });

  const ei = $('#editTodo') || $('#editList'); if (ei) ei.focus();
  document.querySelectorAll('nav button[data-act="tab"]').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  document.querySelectorAll('.theme-sw button').forEach(b => b.classList.toggle('on', b.dataset.th === themeNow()));
  renderMiniFocus();
  renderOverlays();
}
setInterval(() => {
  const hm = new Date().toTimeString().slice(0, 5), t = TODAY(), tmr = TOMORROW();
  S.habits.forEach(h => {
    if (h.rem === hm && !isDone(h, t) && !locked(h, t) && (!S.bad[t] || h.ess) && isSched(h, new Date()) && S.sent[h.id] !== t + hm) {
      S.sent[h.id] = t + hm; save(); toast('Reminder: ' + h.name);
      try { window.desktop && window.desktop.notify('Reminder', h.name); } catch (e) {}
    }
  });
  S.todos.forEach(x => {
    if (x.done) return;
    if (x.timeAt && x.dueDate === t && x.timeAt === hm && S.sent['n:' + x.id] !== t + hm) {   // a to-do typed with a time
      S.sent['n:' + x.id] = t + hm; save(); toast('Now: ' + x.text);
      try { window.desktop && window.desktop.notify('Now', x.text); } catch (e) {}
    }
    const lst = S.lists.find(l => l.id === (x.list || 'q'));
    const effDate = x.dueDate || (lst && lst.date) || null;
    const rTime = x.remTime || '09:00';
    if (effDate === tmr && rTime === hm && S.sent['t:' + x.id] !== t + hm) {
      S.sent['t:' + x.id] = t + hm; save();
      toast('Tomorrow: ' + x.text);
      try { window.desktop && window.desktop.notify('Upcoming Tomorrow', x.text); } catch (e) {}
    }
  });
}, 20000);
if (window.desktop && window.desktop.platform === 'darwin') document.documentElement.classList.add('mac');
render();
cloudStart();
