// calendar.js: Calendar tab: month grid, scheduled lists, day notes.

function vCalendar() {
  const y = hcal.getFullYear(), m = hcal.getMonth(), start = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate(), t = TODAY();
  let c = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<b>${x}</b>`).join('') + '<span></span>'.repeat(start);
  for (let d = 1; d <= len; d++) {
    const k = iso(new Date(y, m, d)), n = dayInfo(k), p = S.habits.length ? n.hs.length / S.habits.length : 0;
    const fMin = n.fs.reduce((a, f) => a + f.m, 0);
    const hasPlanned = S.lists.some(l => l.date === k) || S.todos.some(x => x.dueDate === k);
    const bg = n.hs.length + n.ts.length + n.fs.length ? `background:color-mix(in srgb,var(--acc) ${Math.round(12 + 55 * p)}%,var(--card))` : '';
    const nb = bdOn(k).length, nr = S.subs.filter(s => subActive(s) && s.next === k).length;
    const dots = (n.hs.length || fMin || hasPlanned || nb || nr) ? `<div class="d-dots">${n.hs.length ? '<i class="h"></i>' : ''}${fMin ? '<i class="f"></i>' : ''}${hasPlanned ? '<i class="p"></i>' : ''}${nb ? '<i class="b"></i>' : ''}${nr ? '<i class="r"></i>' : ''}</div>` : '';
    c += `<button class="d hd ${k === hsel ? 'sel' : ''} ${k === t ? 'now' : ''} ${S.bad[k] ? 'prot' : ''}" data-act="hday" data-d="${k}" style="${bg}"><span>${d}</span>${dots}</button>`;
  }

  const isFuture = hsel > t;
  const n = dayInfo(hsel), min = n.fs.reduce((a, f) => a + f.m, 0), hasLogs = n.hs.length + n.ts.length + n.fs.length > 0;
  const label = new Date(hsel + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const noteVal = S.notes[hsel] || '';

  const dayLists = S.lists.filter(l => l.date === hsel);
  const looseTasks = S.todos.filter(x => x.dueDate === hsel && !dayLists.some(l => l.id === x.list));
  const hasPlanned = dayLists.length > 0 || looseTasks.length > 0;

  const plannedListsHtml = dayLists.map(l => {
    const items = S.todos.filter(x => x.list === l.id);
    return `<section class="group" style="margin-bottom:.75rem">
      <div class="row">
        <div class="grow">${editList === l.id ? `<input id="editList" data-l="${l.id}" value="${esc(l.name)}">` : `<b>${esc(l.name)}</b>`}<small>${items.length} ${items.length === 1 ? 'task' : 'tasks'}</small></div>
        <button class="x" data-act="renameList" data-l="${l.id}" aria-label="Rename">\u270e</button>
        <button class="danger" style="min-height:1.75rem;padding:0 .5rem;font-size:.75rem" data-act="delList" data-l="${l.id}">${armed === 'l' + l.id ? 'Confirm' : 'Delete'}</button>
      </div>
      <ul class="list">${items.map(x => todoRow(x, true)).join('') || '<li class="empty">No tasks in this list yet.</li>'}</ul>
      <div class="add" style="margin-top:.5rem">
        <input type="text" data-linput="${l.id}" placeholder="Add task to ${esc(l.name)}">
        <div class="add-time" style="width:6.75rem;flex:none">${customTime('rem:' + l.id, calRem[l.id] || '09:00', { align: 'left' })}</div>
        <button class="pri" data-act="addCalTodo" data-l="${l.id}" data-d="${hsel}">Add</button>
      </div>
    </section>`;
  }).join('');

  const quickDayTasksHtml = `<section class="group" style="margin-bottom:.75rem">
    <div class="row"><div class="grow"><b>Scheduled Quick Tasks</b><small>Appears on ${hsel === t ? 'Today' : hsel} &bull; Day-before reminder</small></div></div>
    <ul class="list">${looseTasks.map(x => todoRow(x, true)).join('') || '<li class="empty">No standalone tasks scheduled for this date.</li>'}</ul>
    <div class="add" style="margin-top:.5rem">
      <input type="text" data-linput="cal-q" placeholder="Add task for this date...">
      <div class="add-time" style="width:6.75rem;flex:none">${customTime('rem:cal-q', calRem['cal-q'] || '09:00', { align: 'left' })}</div>
      <button class="pri" data-act="addCalTodo" data-l="q" data-d="${hsel}">Add</button>
    </div>
  </section>`;

  return `<header class="hero-bar">
    <div><h1>Calendar</h1><small>Review past completions or schedule Quick To-Do lists for future dates.</small></div>
    
  </header>
  ${calUpcoming()}
  <div class="hsplit">
    <div class="card" style="padding:1.125rem">
      <div class="calh"><button class="icon-btn" data-act="hprev" aria-label="Previous month">\u2039</button><b>${hcal.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button class="icon-btn" data-act="hnext" aria-label="Next month">\u203a</button></div>
      <div class="cal">${c}</div>
      <div class="row" style="justify-content:center;gap:.875rem;margin-top:.75rem;font-size:.75rem;color:var(--mu);flex-wrap:wrap">
        <span class="row" style="gap:.35rem"><i style="width:8px;height:8px;border-radius:50%;background:var(--at);display:inline-block"></i>Habits</span>
        <span class="row" style="gap:.35rem"><i style="width:8px;height:8px;border-radius:50%;background:var(--gr);display:inline-block"></i>Focus</span>
        <span class="row" style="gap:.35rem"><i style="width:8px;height:8px;border-radius:50%;background:var(--am);display:inline-block"></i>Scheduled / Bad Day</span>
        <span class="row" style="gap:.35rem"><i style="width:8px;height:8px;border-radius:50%;background:var(--rf);display:inline-block"></i>Birthday</span>
        <span class="row" style="gap:.35rem"><i style="width:8px;height:8px;border-radius:50%;background:var(--fa);display:inline-block"></i>Renewal</span>
      </div>
    </div>

    <div class="card" style="padding:1.25rem">
      <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem">
        <div>
          <div class="row" style="gap:.5rem;flex-wrap:wrap">
            <h2>${label}</h2>
            ${isFuture ? '<span class="chip">Future Date</span>' : hsel === t ? '<span class="chip">Today</span>' : ''}
            ${S.bad[hsel] ? '<span class="chip" style="background:var(--amb);color:var(--am)">Bad Day</span>' : ''}
          </div>
          <small>${hasLogs ? `${n.hs.length} of ${S.habits.length} habits &bull; ${n.ts.length} completed tasks${min ? ` &bull; ${min} min focused` : ''}` : isFuture ? 'Plan to-do lists for this date (includes a day-before reminder).' : 'No completed logs recorded on this day.'}</small>
        </div>
        <div class="row" style="gap:.375rem">
          ${hsel >= t ? `<button class="pri" style="min-height:2rem;font-size:.8125rem" data-act="togCalNewList">+ New List for Date</button>` : ''}
          ${(hasLogs || hasPlanned) ? `<button class="icon-btn" data-act="dayMenu" aria-label="More options" title="More options">•••</button>` : ''}
        </div>
      </div>

      ${showCalNewList && hsel >= t ? `<div class="inline-add" style="margin-top:.875rem"><input id="newCalList" placeholder="List name (e.g. Travel, Deadline)" aria-label="New list name for ${hsel}"><button class="pri" data-act="addCalList" data-d="${hsel}">Create List</button></div>` : ''}

      ${hsel >= t ? `<div class="h-group">
        <div class="h-group-title">Scheduled To-Do Lists (${dayLists.length + (looseTasks.length ? 1 : 0)})</div>
        ${plannedListsHtml}
        ${quickDayTasksHtml}
      </div>` : ''}

      ${calBirthdays(hsel)}${calRenewals(hsel)}
      ${n.hs.length ? `<div class="h-group"><div class="h-group-title">Habits Completed (${n.hs.length})</div>${n.hs.map(h => `<div class="hitem"><span style="color:var(--at)">●</span> ${esc(h.name)}</div>`).join('')}</div>` : ''}
      ${n.ts.length ? `<div class="h-group"><div class="h-group-title">To-Dos Finished (${n.ts.length})</div>${n.ts.map(x => `<div class="hitem"><span style="color:var(--gr)">✓</span> ${esc(x.text)}</div>`).join('')}</div>` : ''}
      ${n.fs.length ? `<div class="h-group"><div class="h-group-title">Focus Sessions (${min} min)</div>${n.fs.map(f => `<div class="hitem">⏱ <b>${f.m} min</b> on ${esc(f.name)}</div>`).join('')}</div>` : ''}

      <div class="h-group">
        <div class="h-group-title">${isFuture ? 'Date Notes / Agenda' : 'Daily Reflection / Notes'}</div>
        <textarea id="dayNote" data-d="${hsel}" rows="3" placeholder="${isFuture ? 'Add notes, links, or details for this date...' : 'How did this day go? Write a quick reflection...'}">${esc(noteVal)}</textarea>
      </div>
    </div>
  </div>`;
}
