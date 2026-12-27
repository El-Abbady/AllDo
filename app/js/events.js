// events.js: Clicks, keys, right-click menu, horizontal drag scrolling.

/* Smooth mouse-drag & wheel horizontal scroll for .hscroll containers */
let hDrag = null;
document.addEventListener('pointerdown', e => {
  const hs = e.target.closest('.hscroll');
  if (!hs || e.button !== 0) return;
  hDrag = { el: hs, pid: e.pointerId, x: e.clientX, left: hs.scrollLeft };
  hs.classList.add('dragging');
  try { hs.setPointerCapture(e.pointerId); } catch (_) {}
});
document.addEventListener('pointermove', e => {
  if (!hDrag) return;
  hDrag.el.scrollLeft = hDrag.left - (e.clientX - hDrag.x);
});
function endHDrag() {
  if (!hDrag) return;
  hDrag.el.classList.remove('dragging');
  try { hDrag.el.releasePointerCapture(hDrag.pid); } catch (_) {}
  hDrag = null;
}
document.addEventListener('pointerup', endHDrag);
document.addEventListener('pointercancel', endHDrag);
document.addEventListener('wheel', e => {
  const hs = e.target.closest('.hscroll');
  if (!hs) return;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && hs.scrollWidth > hs.clientWidth) {
    hs.scrollLeft += e.deltaY;
    e.preventDefault();
  }
}, { passive: false });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!e.target.closest('#ctx')) $('#ctx').style.display = 'none';
  if (!e.target.closest('#pop') && (!b || b.dataset.act !== 'dayMenu')) $('#pop').style.display = 'none';
  if (!e.target.closest('.dd')) document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open'));
  if (!e.target.closest('.tp')) document.querySelectorAll('.tp.open').forEach(x => x.classList.remove('open'));
  if (!b) return;

  if (b.dataset.act === 'closeOv' && e.target.closest('[data-stop]') && !e.target.closest('button[data-act="closeOv"]')) return;

  const a = b.dataset.act, t = TODAY(), h = S.habits.find(x => x.id === b.dataset.h);

  if (a === 'setTab') { setTab = b.dataset.v; render(); }
  else if (a === 'pinSetup') { openPin('set'); }
  else if (a === 'pinChange') { openPin('verify-change'); }
  else if (a === 'pinDisable') { openPin('verify-disable'); }
  else if (a === 'pinLockNow') { lockNow(); }
  else if (a === 'pinToggleHide') { setPinAutoHide(!pinAutoHide()); render(); }
  else if (a === 'theme') { setTheme(b.dataset.th); }
  else if (a === 'themeNext') { const o = ['indigo', 'blue', 'palladian'], n = o[(o.indexOf(themeNow()) + 1) % 3]; setTheme(n); toast('Theme: ' + THEME_NAMES[n]); }
  else if (a === 'ddTog') {
    const wrap = b.closest('.dd'), wasOpen = wrap.classList.contains('open');
    document.querySelectorAll('.dd.open,.tp.open').forEach(x => x.classList.remove('open'));
    if (!wasOpen) wrap.classList.add('open');
    return;
  }
  else if (a === 'ddPick') {
    const dd = b.dataset.dd, v = b.dataset.v;
    if (dd === 'tlen') { T.len = +v; T.left = T.len * 60; render(); return; }
    if (dd === 'ttarget') { T.target = v; render(); return; }
    if (dd === 'sleepLink') { S.sleepLink = v; save(); toast('Wake Up habit link updated'); render(); return; }
    if (dd === 'aSnz') { syncAF(); AF.snooze = +v; render(); return; }
    if (dd.startsWith('pf-')) { pfPick(dd.slice(3), v); return; }
    if (dd.startsWith('sf-')) { sfPick(dd.slice(3), v); return; }
    if (dd === 'aSound') { S.alarmSound = v; save(); initAudio(); playAlarmSound(); render(); return; }
    if (dd === 'hAfter') { syncDrawer(); HD.after = v; renderOverlays(); return; }
    if (dd === 'hDur') { syncDrawer(); HD.dur = +v; renderOverlays(); return; }
  }
  else if (a === 'tpTog') {
    const wrap = b.closest('.tp'), wasOpen = wrap.classList.contains('open');
    document.querySelectorAll('.dd.open,.tp.open').forEach(x => x.classList.remove('open'));
    if (!wasOpen) {
      wrap.classList.add('open');
      wrap.querySelectorAll('.tp-cell.on').forEach(c => c.scrollIntoView({ block: 'center' }));
    }
    return;
  }
  else if (a === 'tpH') {
    const tpId = b.dataset.tp, cur = getTimeVal(tpId), mm = (cur && cur.includes(':')) ? cur.split(':')[1] : '00';
    setTimeVal(tpId, b.dataset.h + ':' + mm, true);
    return;
  }
  else if (a === 'tpM') {
    const tpId = b.dataset.tp, cur = getTimeVal(tpId), hh = (cur && cur.includes(':')) ? cur.split(':')[0] : '09';
    setTimeVal(tpId, hh + ':' + b.dataset.m, false);
    return;
  }
  else if (a === 'tpPre') { setTimeVal(b.dataset.tp, b.dataset.v, false); return; }
  else if (a === 'tpClear') { setTimeVal(b.dataset.tp, '', false); return; }
  else if (a === 'navtog') S.navMini = !S.navMini;
  else if (a === 'togNewList') { showNewList = !showNewList; render(); if (showNewList) $('#newList').focus(); return; }
  else if (a === 'togCalNewList') { showCalNewList = !showCalNewList; render(); if (showCalNewList) $('#newCalList').focus(); return; }
  else if (a === 'focusItem') { startFocusOn(b.dataset.id, +(b.dataset.dur || 0)); }
  else if (a === 'openNewHabit') { NH = []; HD = { name: '', items: '', after: '', dur: 30, rem: '', kind: 'good' }; habitDrawer = true; render(); $('#hName').focus(); return; }
  else if (a === 'editHabitDrawer') { e.stopPropagation(); const eh = S.habits.find(x => x.id === b.dataset.h); HD = { name: eh ? eh.name : '', items: eh ? eh.items.map(i => (i.dont ? '! ' : '') + i.text).join('\n') : '', after: (eh && eh.after) || '', dur: (eh && eh.dur) || 30, rem: (eh && eh.rem) || '', kind: (eh && eh.kind) || 'good' }; habitDrawer = b.dataset.h; render(); $('#hName').focus(); return; }
  else if (a === 'planDay') { planDay(); }
  else if (a === 'planUndo') { planUndo(); }
  else if (a === 'planRedo') { planRedoNow(); }
  else if (a === 'bslip') { const x = S.habits.find(z => z.id === b.dataset.h); x.slips = (x.slips || []).includes(t) ? x.slips.filter(d => d !== t) : [...(x.slips || []), t]; }
  else if (a === 'hkind') { syncDrawer(); HD.kind = b.dataset.v; renderOverlays(); return; }
  else if (a === 'aTest') { initAudio(); playAlarmSound(); return; }
  else if (a === 'syncNow') { syncNow(); return; }
  else if (a === 'signOut') { signOut(); return; }
  else if (a === 'exportData') { exportData(); return; }
  else if (a === 'importPick') { $('#importFile').click(); return; }
  else if (a === 'openBackups') { try { window.desktop.openBackups(); } catch (err) {} return; }
  else if (a === 'openSettings') { view = 'settings'; }
  else if (a === 'closeOv') { habitDrawer = false; showSettings = false; armed = null; }
  else if (a === 'dayMenu') {
    const pop = $('#pop'), r = b.getBoundingClientRect();
    pop.innerHTML = `<button class="danger" data-act="hdelday">🗑 Clear This Day</button>`;
    pop.style.display = 'flex';
    pop.style.left = Math.min(window.innerWidth - 195, r.left - 130) + 'px';
    pop.style.top = (r.bottom + 6) + 'px';
    return;
  }
  else if (a === 'tab') { view = b.dataset.v; window.scrollTo(0, 0); }
  else if (a === 'habit') { const l = h.log[t] = h.log[t] || {}; l.d = l.d ? 0 : 1; }
  else if (a === 'item') { const l = h.log[t] = h.log[t] || { i: {} }; l.i = l.i || {}; l.i[b.dataset.i] ? delete l.i[b.dataset.i] : l.i[b.dataset.i] = 1; }
  else if (a === 'todo') { const x = S.todos.find(z => z.id === b.dataset.t); x.done = !x.done; x.doneAt = x.done ? t : null; }
  else if (a === 'delTodo') S.todos = S.todos.filter(z => z.id !== b.dataset.t);
  else if (a === 'addTodo') { const i = document.querySelector(`[data-linput="${b.dataset.l}"]`), v = i.value.trim(); if (!v) return i.focus(); S.todos.unshift({ id: uid(), text: v, done: false, list: b.dataset.l }); focusL = b.dataset.l; }
  else if (a === 'addCalTodo') {
    const key = b.dataset.l === 'q' ? 'cal-q' : b.dataset.l;
    const i = document.querySelector(`[data-linput="${key}"]`);
    const v = i.value.trim(); if (!v) return i.focus();
    const remTime = calRem[key] || '09:00';
    S.todos.unshift({ id: uid(), text: v, done: false, list: b.dataset.l, dueDate: b.dataset.d, remTime });
    focusL = key;
  }
  else if (a === 'addList') { const i = $('#newList'), v = i.value.trim(); if (!v) return i.focus(); S.lists.push({ id: uid(), name: v }); focusL = S.lists[S.lists.length - 1].id; showNewList = false; }
  else if (a === 'addCalList') { const i = $('#newCalList'), v = i.value.trim(); if (!v) return i.focus(); const nid = uid(); S.lists.push({ id: nid, name: v, date: b.dataset.d }); focusL = nid; showCalNewList = false; }
  else if (a === 'renameList') editList = b.dataset.l;
  else if (a === 'delList') { const key = 'l' + b.dataset.l; if (armed !== key) { armed = key; setTimeout(() => { if (armed === key) { armed = null; render(); } }, 4000); } else { armed = null; S.todos = S.todos.filter(x => x.list !== b.dataset.l); S.lists = S.lists.filter(z => z.id !== b.dataset.l); } }
  else if (a === 'day') { const k = b.dataset.d; if (isBad(h)) { h.slips = (h.slips || []).includes(k) ? h.slips.filter(d => d !== k) : [...(h.slips || []), k]; } else if (isDone(h, k)) delete h.log[k]; else h.log[k] = { d: 1, i: Object.fromEntries(h.items.map(i => [i.id, 1])) }; }
  else if (a === 'ndays') { const d = +b.dataset.d; NH = NH.includes(d) ? NH.filter(x => x !== d) : [...NH, d]; b.classList.toggle('on'); b.setAttribute('aria-pressed', NH.includes(d)); return; }
  else if (a === 'hdays') { syncDrawer(); const d = +b.dataset.d, cur = h.days || []; h.days = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d]; if (h.days.length === 7) h.days = []; }
  else if (a === 'tldel') S.todos = S.todos.filter(z => z.id !== b.dataset.id);
  else if (a === 'tv') tv = b.dataset.v;
  else if (a === 'tlh') { if (isDone(h, t)) delete h.log[t]; else h.log[t] = { d: 1, i: Object.fromEntries(h.items.map(i => [i.id, 1])) }; }
  else if (a === 'tladd') { const n = new Date(), m = Math.min(TL1 - 30, Math.max(TL0, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 30) * 30)); (S.plan[t] = S.plan[t] || {})[b.dataset.id] = m; }
  else if (a === 'tlclear') (S.plan[t] = S.plan[t] || {})[b.dataset.id] = -1;
  else if (a === 'aday') { syncAF(); const d = +b.dataset.d; AF.days = AF.days.includes(d) ? AF.days.filter(x => x !== d) : [...AF.days, d]; }
  else if (a === 'asave') {
    syncAF(); if (!AF.time) return; initAudio();
    const fixedLabel = AF.fixed === 'sleep' ? 'Sleep' : AF.fixed === 'wake' ? 'Wake Up' : AF.label.trim();
    const al = { id: AF.id || uid(), fixed: AF.fixed || null, time: AF.time, label: fixedLabel, days: [...AF.days], snooze: AF.snooze, on: true, last: '' };
    S.alarms = S.alarms.filter(x => x.id !== al.id).concat(al).sort((p, q) => p.time.localeCompare(q.time));
    AF = newAF();
    toast((fixedLabel || 'Alarm') + ' set for ' + until(nextRing(al)) + ' from now');
  }
  else if (a === 'aedit') {
    const al = S.alarms.find(x => x.id === b.dataset.a);
    AF = { id: al.id, fixed: al.fixed || null, time: al.time, label: al.label, days: [...al.days], snooze: al.snooze };
    render();
    const fc = $('#alarmFormCard'); if (fc) fc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  else if (a === 'acancel') AF = newAF();
  else if (a === 'atoggle') { const al = S.alarms.find(x => x.id === b.dataset.a); al.on = !al.on; al.last = ''; if (al.on) { initAudio(); toast((al.label || 'Alarm') + ' set for ' + until(nextRing(al)) + ' from now'); } }
  else if (a === 'adel') { const al = S.alarms.find(x => x.id === b.dataset.a); if (al && !al.fixed) S.alarms = S.alarms.filter(x => x.id !== b.dataset.a); }
  else if (a === 'rsnooze') { const id = R.id, al = S.alarms.find(x => x.id === id), m = (al && al.snooze) || 10; hideRing(); R = { id, snoozeAt: Date.now() + m * 6e4 }; toast('Snoozed for ' + m + ' minutes'); }
  else if (a === 'rstop') {
    const al = S.alarms.find(x => x.id === R.id); hideRing();
    if (al && !al.days.length && !al.fixed) al.on = false;
    R = null;
    if (al && al.fixed === 'wake' && S.sleepLink) { const lh = S.habits.find(x => x.id === S.sleepLink); if (lh) toast('Time for your morning habit: ' + lh.name); }
  }
  else if (a === 'editTodo') editId = b.dataset.t;
  else if (a === 'hday') hsel = b.dataset.d;
  else if (a === 'hprev') hcal = new Date(hcal.getFullYear(), hcal.getMonth() - 1, 1);
  else if (a === 'hnext') hcal = new Date(hcal.getFullYear(), hcal.getMonth() + 1, 1);
  else if (a === 'tmore') T.more = !T.more;
  else if (a === 'treset') { T.run = false; T.left = T.len * 60; }
  else if (a === 'tstart') { T.run = true; T.end = Date.now() + T.left * 1000; }
  else if (a === 'tpause') { T.left = remain(); T.run = false; }
  else if (a === 'tstop') { if (T.run) T.left = remain(); logFocus(T.len * 60 - T.left); T.run = false; T.left = T.len * 60; }
  else if (a === 'hdelday') { $('#pop').style.display = 'none'; wipe(hsel); }
  else if (a === 'hdelall') {
    if (armed !== 'all') { armed = 'all'; setTimeout(() => { if (armed === 'all') { armed = null; render(); } }, 4000); }
    else { armed = null; showSettings = false; wipe(null); }
  }
  else if (a === 'cprev') tcal = new Date(tcal.getFullYear(), tcal.getMonth() - 1, 1);
  else if (a === 'cnext') tcal = new Date(tcal.getFullYear(), tcal.getMonth() + 1, 1);
  else if (a === 'coll') { const k = b.dataset.id; if (S.collapsed[k]) delete S.collapsed[k]; else S.collapsed[k] = true; }
  else if (a === 'collall') { b.dataset.k.split(',').forEach(k => { if (+b.dataset.v) S.collapsed[k] = true; else delete S.collapsed[k]; }); }
  else if (a === 'mday') { hsel = b.dataset.d; hcal = new Date(hsel + 'T12:00'); view = 'calendar'; }
  else if (a === 'bad') { S.bad[t] ? delete S.bad[t] : S.bad[t] = 1; }
  else if (a === 'star') { if (!h.ess && S.habits.filter(x => x.ess).length >= 2) return toast('Pick up to 2 essentials. Unstar one first.'); h.ess = !h.ess; }
  else if (a === 'slip' || a === 'unslip') { const i = h.items.find(x => x.id === b.dataset.i); i.slips = (i.slips || []).filter(d => d !== t); if (a === 'slip') { i.slips.push(t); if (h.log[t] && h.log[t].i) delete h.log[t].i[i.id]; } }
  else if (a === 'pick') { sel = b.dataset.h === 'all' ? null : (sel === b.dataset.h ? null : b.dataset.h); }
  else if (a === 'prev') cal = new Date(cal.getFullYear(), cal.getMonth() - 1, 1);
  else if (a === 'next') cal = new Date(cal.getFullYear(), cal.getMonth() + 1, 1);
  else if (a === 'delHabit') { syncDrawer(); if (armed !== h.id) { armed = h.id; setTimeout(() => { armed = null; render(); }, 4000); } else { S.habits = S.habits.filter(z => z.id !== h.id); sel = null; armed = null; habitDrawer = false; } }
  else if (a === 'saveHabitDrawer') {
    const name = $('#hName').value.trim(); if (!name) return $('#hName').focus();
    const rawItems = ($('#hItems') ? $('#hItems').value : '').split('\n').map(s => s.trim()).filter(Boolean);
    const afterVal = HD.after, durVal = +HD.dur, remVal = HD.rem;
    if (h) {
      for (let p = S.habits.find(x => x.id === afterVal); p; p = S.habits.find(x => x.id === p.after)) if (p.id === h.id) return toast('That would make a loop.');
      h.name = name; h.after = afterVal; h.dur = durVal; h.rem = remVal;
      if (HD.kind === 'bad') { h.kind = 'bad'; h.since = h.since || TODAY(); h.slips = h.slips || []; h.days = []; h.after = ''; h.rem = ''; } else delete h.kind;
      h.items = rawItems.map(x => { const dont = x[0] === '!', text = x.replace(/^!\s*/, ''), old = h.items.find(i => i.text === text && i.dont === dont); return old || { id: uid(), text, dont, since: TODAY(), slips: [] }; });
    } else {
      const items = rawItems.map(s => ({ id: uid(), text: s.replace(/^!\s*/, ''), dont: s[0] === '!', since: TODAY(), slips: [] }));
      const n = { id: uid(), name, emoji: '', rem: remVal, goal: 7, days: NH.length === 7 ? [] : [...NH], after: afterVal, ess: false, dur: durVal, items, log: {} };
      if (HD.kind === 'bad') { n.kind = 'bad'; n.items = []; n.days = []; n.rem = ''; n.after = ''; n.since = TODAY(); n.slips = []; }
      S.habits.push(n); sel = n.id; NH = [];
    }
    habitDrawer = false;
  }
  save(); render();
  if (a === 'addTodo' || a === 'addList' || a === 'addCalTodo' || a === 'addCalList') { const i = document.querySelector(`[data-linput="${focusL}"]`); if (i) i.focus(); }
});
document.addEventListener('contextmenu', e => {
  const row = e.target.closest('.trow');
  if (!row) return;
  e.preventDefault();
  const id = row.dataset.t, ctx = $('#ctx');
  ctx.innerHTML = `
    <button data-act="editTodo" data-t="${id}">✎ Edit task</button>
    <button data-act="focusItem" data-id="${id}">▶ Focus on this</button>
    <button class="danger" data-act="delTodo" data-t="${id}">× Delete task</button>`;
  ctx.style.display = 'flex';
  ctx.style.left = Math.min(window.innerWidth - 200, e.clientX) + 'px';
  ctx.style.top = Math.min(window.innerHeight - 140, e.clientY) + 'px';
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('#ctx').style.display = 'none'; $('#pop').style.display = 'none'; document.querySelectorAll('.dd.open,.tp.open').forEach(x => x.classList.remove('open')); editId = null; editList = null; habitDrawer = false; showSettings = false; render(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); S.navMini = !S.navMini; save(); render(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
    e.preventDefault(); view = 'today'; tv = 'list'; render();
    const inp = document.querySelector('[data-linput="q"]') || document.querySelector('[data-linput]');
    if (inp) inp.focus();
    return;
  }
  if (e.key === 'Enter' && e.target.id === 'editTodo') e.target.blur();
  else if (e.key === 'Enter' && e.target.dataset.linput) {
    const key = e.target.dataset.linput;
    const btn = key === 'cal-q' ? document.querySelector('[data-act="addCalTodo"][data-l="q"]') : (document.querySelector(`[data-act="addCalTodo"][data-l="${key}"]`) || document.querySelector(`[data-act="addTodo"][data-l="${key}"]`));
    if (btn) btn.click();
  }
  else if (e.key === 'Enter' && e.target.id === 'newList') document.querySelector('[data-act="addList"]').click();
  else if (e.key === 'Enter' && e.target.id === 'newCalList') document.querySelector('[data-act="addCalList"]').click();
  else if (e.key === 'Enter' && e.target.id === 'editList') e.target.blur();
  else if (e.key === 'Enter' && e.target.id === 'hName') { e.preventDefault(); document.querySelector('[data-act="saveHabitDrawer"]').click(); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target.id === 'hItems') { e.preventDefault(); document.querySelector('[data-act="saveHabitDrawer"]').click(); }
  else if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    const tabs = { '1': 'today', '2': 'habits', '3': 'calendar', '4': 'alarm', '5': 'birthdays', '6': 'subscriptions', '7': 'settings' };
    if (tabs[e.key]) { view = tabs[e.key]; window.scrollTo(0, 0); render(); }
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'dayNote') {
    const d = e.target.dataset.d, v = e.target.value;
    if (v.trim()) S.notes[d] = v; else delete S.notes[d];
    save();
  }
});
function saveEdit(i) { if (editId === null) return; const x = S.todos.find(z => z.id === i.dataset.t); if (x && i.value.trim()) x.text = i.value.trim(); editId = null; save(); render(); }
function saveList(i) { if (editList === null) return; const l = S.lists.find(z => z.id === i.dataset.l); if (l && i.value.trim()) l.name = i.value.trim(); editList = null; save(); render(); }
document.addEventListener('focusout', e => { if (e.target.id === 'editTodo') saveEdit(e.target); else if (e.target.id === 'editList') saveList(e.target); });

/* Restore from a backup file chosen in Data & Settings. */
document.addEventListener('change', e => { if (e.target.id === 'importFile' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; } });
