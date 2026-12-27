// today.js: Today tab: habit cards, to-do lists, month calendar.

/* --- 1. TODAY TAB --- */
function habitCard(h, t) {
  const done = isDone(h, t), e = h.log[t] || {}, col = !!S.collapsed['h:' + h.id];
  const pct = done ? 100 : (h.items.length ? Math.round(checked(h, t) / h.items.length * 100) : 0);
  const right = h.items.length
    ? `<span class="chip">${done ? 'Done' : checked(h, t) + '/' + h.items.length}</span>`
    : `<button class="tick ${done ? 'on' : ''}" data-act="habit" data-h="${h.id}" aria-pressed="${done}" aria-label="Mark ${esc(h.name)} done">✓</button>`;
  const body = h.items.length ? `<ul class="list">${h.items.map(i => `<li class="${slipped(i, t) ? 'slipped' : ''}"><label><input type="checkbox" data-act="item" data-h="${h.id}" data-i="${i.id}" ${e.i && e.i[i.id] ? 'checked' : ''} ${slipped(i, t) ? 'disabled' : ''}><span>${esc(i.text)}</span>${i.dont ? '<em class="chip no">avoid</em>' : ''}</label>${i.dont ? runRow(h, i, t) : ''}</li>`).join('')}</ul>` : '';
  return `<article class="habit ${done ? 'done' : ''}">
    <div class="h-prog"><i style="width:${pct}%"></i></div>
    <div class="row">
      <button class="chev" data-act="coll" data-id="h:${h.id}" aria-expanded="${!col}" aria-label="${col ? 'Expand' : 'Collapse'} ${esc(h.name)}"></button>
      <div class="grow"><b>${esc(h.name)}</b>${col ? '' : `<small>${streak(h)} ${unit(h)} streak${wkly(h) ? ', ' + ORD.filter(d => h.days.includes(d)).map(d => DN[d]).join(' ') : ''}, ${h.dur || 30} min${h.rem ? ', ' + h.rem : ''}</small>`}</div>
      <button class="foc-trigger" data-act="focusItem" data-id="${h.id}" data-dur="${h.dur || 30}" title="Focus on ${esc(h.name)} (${h.dur || 30}m)" aria-label="Focus on ${esc(h.name)}">▶</button>
      ${right}
      <button class="star ${h.ess ? 'on' : ''}" data-act="star" data-h="${h.id}" aria-label="Essential on bad days" title="Essential on bad days">★</button>
    </div>${col ? '' : body}</article>`;
}
const lockedCard = h => `<article class="habit lock"><div class="row"><span>🔒</span><div class="grow"><b>${esc(h.name)}</b><small>Unlocks after ${esc(S.habits.find(x => x.id === h.after).name)}</small></div></div></article>`;
function runRow(h, i, t) {
  const r = runs(i), what = esc(i.text.replace(/^(no|avoid|don’t|dont)\s+/i, ''));
  const btn = slipped(i, t) ? `<button data-act="unslip" data-h="${h.id}" data-i="${i.id}">Undo Slip</button>` : `<button data-act="slip" data-h="${h.id}" data-i="${i.id}">Slipped</button>`;
  return `<div class="run"><b>${r.cur} ${r.cur === 1 ? 'day' : 'days'} without ${what}</b>${slipped(i, t) ? '<span class="chip no">Slipped today</span>' : ''}<span>best ${r.best}, 30d slips ${r.n}</span>${btn}</div>`;
}
const todoRow = (x, showRem = false) => `<li class="trow" data-t="${x.id}">
  <label><input type="checkbox" data-act="todo" data-t="${x.id}" ${x.done ? 'checked' : ''}>${editId === x.id ? `<input id="editTodo" data-t="${x.id}" value="${esc(x.text)}" style="flex:1;min-width:0;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)">` : `<span class="${x.done ? 'strike' : ''}">${esc(x.text)}</span>`}</label>
  <div class="trow-acts">
    ${x.timeAt ? `<span class="rem-pill" title="Starts at ${x.timeAt}">${x.timeAt}</span>` : ''}
    ${showRem && x.remTime ? `<span class="rem-pill" title="Day-before reminder at ${x.remTime}">🔔 ${x.remTime}</span>` : ''}
    ${editId === x.id || x.done ? '' : `<button class="foc-trigger" data-act="focusItem" data-id="${x.id}" title="Focus on this task" aria-label="Focus on ${esc(x.text)}">▶</button>`}
    ${editId === x.id ? '' : `<button class="x" data-act="editTodo" data-t="${x.id}" aria-label="Edit">✎</button>`}
    <button class="x" data-act="delTodo" data-t="${x.id}" aria-label="Delete">×</button>
  </div>
</li>`;
function todayLists() {
  const t = TODAY();
  return S.lists.filter(l => !l.date || l.date <= t);
}
function todoGroups(td, bad) {
  const lists = todayLists();
  const cards = lists.map(l => {
    const items = td.filter(x => (x.list || 'q') === l.id);
    const open = items.filter(x => !x.done).length;
    const col = !!S.collapsed['l:' + l.id];
    if (bad && !items.length) return '';
    const dateBadge = l.date && l.date < TODAY() ? ` &bull; <span style="color:var(--am)">From ${l.date}</span>` : '';
    const head = `<div class="row"><button class="chev" data-act="coll" data-id="l:${l.id}" aria-expanded="${!col}" aria-label="${col ? 'Expand' : 'Collapse'} ${esc(l.name)}"></button><div class="grow">${editList === l.id ? `<input id="editList" data-l="${l.id}" value="${esc(l.name)}" aria-label="List name">` : `<b>${esc(l.name)}</b>`}<small>${open} open${dateBadge}</small></div><button class="x" data-act="renameList" data-l="${l.id}" aria-label="Rename ${esc(l.name)}">\u270e</button>${l.id === 'q' ? '' : `<button class="danger" style="min-height:1.75rem;padding:0 .5rem;font-size:.75rem" data-act="delList" data-l="${l.id}">${armed === 'l' + l.id ? 'Confirm' : 'Delete'}</button>`}</div>`;
    const body = `<ul class="list">${items.map(x => todoRow(x, false)).join('') || '<li class="empty">No to-dos yet.</li>'}</ul><div class="add"><input data-linput="${l.id}" placeholder="Add to ${esc(l.name)}" aria-label="Add a to-do to ${esc(l.name)}"><button class="pri" data-act="addTodo" data-l="${l.id}">Add</button></div>`;
    return `<section class="group">${head}${col ? '' : body}</section>`;
  }).join('');
  return `<div class="groups">${cards}</div>`;
}
function todayCal() {
  const y = tcal.getFullYear(), m = tcal.getMonth(), start = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate(), t = TODAY();
  let c = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<b>${x}</b>`).join('') + '<span></span>'.repeat(start);
  for (let d = 1; d <= len; d++) {
    const dt = new Date(y, m, d), k = iso(dt), n = dayInfo(k), p = S.habits.length ? n.hs.length / S.habits.length : 0;
    const hasSched = S.lists.some(l => l.date === k) || S.todos.some(x => x.dueDate === k && !x.done);
    const bg = n.hs.length + n.ts.length + n.fs.length ? `background:color-mix(in srgb,var(--acc) ${Math.round(15 + 70 * p)}%,var(--card))` : '';
    const dot = hasSched ? `<div class="d-dots"><i class="p"></i></div>` : '';
    c += `<button class="d hd ${k === t ? 'sel now' : ''} ${S.bad[k] ? 'prot' : ''}" data-act="mday" data-d="${k}" style="${bg}" aria-label="${dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}"><span>${d}</span>${dot}</button>`;
  }
  return `<div class="card tcal-wrap" style="padding:1rem"><div class="calh"><button class="icon-btn" data-act="cprev" aria-label="Previous month">\u2039</button><b>${tcal.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button class="icon-btn" data-act="cnext" aria-label="Next month">\u203a</button></div><div class="cal">${c}</div></div>`;
}
function badCard(h, t) {
  const slip = (h.slips || []).includes(t), r = runs(h);
  return `<article class="habit bad-habit ${slip ? 'slipped' : 'clean'}"><div class="row"><div class="grow"><b>${esc(h.name)}</b><small>${slip ? 'Slipped today. Your clean days start again tomorrow.' : r.cur + (r.cur === 1 ? ' day' : ' days') + ' clean, best ' + r.best}</small></div><span class="chip ${slip ? 'no' : ''}">${slip ? 'Slipped' : 'Clean today'}</span><button data-act="bslip" data-h="${h.id}">${slip ? 'Undo' : 'I Slipped'}</button></div></article>`;
}
function vToday() {
  const t = TODAY(), tmr = TOMORROW(), bad = !!S.bad[t], ess = S.habits.filter(h => h.ess);
  const hs = bad ? (ess.length ? ess : S.habits.slice(0, 2)) : S.habits.filter(h => isSched(h, new Date()));
  const goodHs = hs.filter(h => !isBad(h)), badHs = S.habits.filter(isBad);
  const avoidHtml = badHs.length ? `<div class="sec-hdr" style="margin-top:1rem"><h2>Avoid</h2><small>Goal: not at all today</small></div><div>${badHs.map(h => badCard(h, t)).join('')}</div>` : '';   // shown in both List and Timeline views   // bad habits are listed separately and are not part of the daily goal

  const visibleTodos = S.todos.filter(x => {
    const lst = S.lists.find(l => l.id === (x.list || 'q'));
    const effDate = x.dueDate || (lst && lst.date) || null;
    if (effDate && effDate > t) return false;
    return x.done ? x.doneAt === t : true;
  });
  const open = visibleTodos.filter(x => !x.done).slice(0, 2);
  const td = visibleTodos.filter(x => x.done ? x.doneAt === t : !bad || open.includes(x));

  const hd = goodHs.filter(h => isDone(h, t)).length, tdd = td.filter(x => x.done).length, tot = goodHs.length + td.length;
  const pct = tot ? Math.round((hd + tdd) / tot * 100) : 0;

  const tmrTasks = S.todos.filter(x => {
    if (x.done) return false;
    const lst = S.lists.find(l => l.id === (x.list || 'q'));
    const effDate = x.dueDate || (lst && lst.date) || null;
    return effDate === tmr;
  });
  const tmrLists = S.lists.filter(l => l.date === tmr);
  const hasTmr = tmrTasks.length > 0 || tmrLists.length > 0;
  const tmrBanner = hasTmr ? `<div class="tmr-banner">
    <div class="row" style="gap:.625rem">
      ${ALARM_SVG}
      <div><b>Upcoming Tomorrow:</b> ${tmrTasks.length} scheduled ${tmrTasks.length === 1 ? 'task' : 'tasks'}${tmrLists.length ? ` across ${tmrLists.map(l => esc(l.name)).join(', ')}` : ''}</div>
    </div>
    <button style="min-height:1.875rem;font-size:.8125rem" data-act="mday" data-d="${tmr}">View Tomorrow →</button>
  </div>` : '';

  const header = `<header class="hero-bar">
    <div class="row" style="flex-wrap:wrap;gap:1rem">
      <div>
        <h1>Today</h1>
        <small>${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} <span class="clk" id="todayClock">${new Date().toTimeString().slice(0, 5)}</span></small>
      </div>
      <div class="goal-pill" role="status">
        <div class="goal-bar"><i style="width:${pct}%"></i></div>
        <span><b>${pct}%</b> Daily Goal &bull; ${hd}/${goodHs.length} Habits &bull; ${tdd}/${td.length} Tasks</span>
      </div>
    </div>
    <div class="row">
      ${segHtml()}
      <button class="bad-btn ${bad ? 'on' : ''}" data-act="bad" aria-pressed="${bad}" aria-label="${bad ? 'End Bad Day Mode' : 'Bad Day Mode'}" title="${bad ? 'Bad Day Mode Active (Click to end)' : 'Bad Day Mode'}">${FACE_SVG}</button>
    </div>
  </header>
  ${bad ? '<div class="bad">Bad day mode is on. Showing only your essentials (starred habits and 2 to-dos). Your streaks are protected today.</div>' : ''}
  ${tmrBanner}
  ${dateBanners()}
  ${nowNextBar()}`;

  if (tv === 'time') {
    return `${header}<div class="bento3 time-mode"><div>${vTimeline()}${avoidHtml}</div><aside>${todayCal()}<div class="foc-wrap">${focusCard()}</div></aside></div>`;
  }

  const todoCol = `<section>
    <div class="sec-hdr">
      <h2>Quick To-Dos</h2>
      <div class="row" style="gap:.375rem">
        <button class="icon-btn" data-act="togNewList" title="New List" aria-label="New List">+</button>
        ${collBtn(todayLists().map(l => 'l:' + l.id))}
      </div>
    </div>
    ${showNewList ? `<div class="inline-add"><input id="newList" placeholder="List name (e.g. Work)" aria-label="New list name"><button class="pri" data-act="addList">Create</button></div>` : ''}
    ${todoGroups(td, bad)}
  </section>`;

  const habitCol = `<section>
    <div class="sec-hdr">
      <h2>Habits</h2>
      ${collBtn(hs.map(h => 'h:' + h.id))}
    </div>
    <div>${goodHs.map(h => locked(h, t) ? lockedCard(h) : habitCard(h, t)).join('') || '<p class="empty">No habits yet. Add one in the Habits tab.</p>'}</div>
    ${avoidHtml}
  </section>`;

  return `${header}<div class="bento3">${todoCol}${habitCol}<aside>${todayCal()}<div class="foc-wrap">${focusCard()}</div></aside></div>`;
}
const segHtml = () => `<div class="seg" role="tablist"><button role="tab" aria-selected="${tv === 'list'}" class="${tv === 'list' ? 'on' : ''}" data-act="tv" data-v="list">List</button><button role="tab" aria-selected="${tv === 'time'}" class="${tv === 'time' ? 'on' : ''}" data-act="tv" data-v="time">Timeline</button></div>`;
