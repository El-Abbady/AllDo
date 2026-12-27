// plan.js: Plan My Day (fills free time on today's timeline) and the Now / Next bar.

let planBackup = null, planRedo = null;   // today's plan before the last Plan My Day, so it can be undone

/* Everything that belongs on today's timeline, with its start time (or null) and length in minutes. */
function planItems() {
  const t = TODAY(), bad = !!S.bad[t], ess = S.habits.filter(h => h.ess);
  const hs = bad ? (ess.length ? ess : S.habits.slice(0, 2)) : S.habits.filter(h => isSched(h, new Date()));
  const visibleTodos = S.todos.filter(x => {
    const lst = S.lists.find(l => l.id === (x.list || 'q'));
    const effDate = x.dueDate || (lst && lst.date) || null;
    if (effDate && effDate > t) return false;
    return x.done ? x.doneAt === t : true;
  });
  const open = visibleTodos.filter(x => !x.done).slice(0, 2);
  const td = visibleTodos.filter(x => x.done ? x.doneAt === t : !bad || open.includes(x));
  return [...hs.filter(h => !isBad(h) && !locked(h, t)).map(h => ({ id: h.id, kind: 'h', name: h.name, done: isDone(h, t), at: planAt(h.id, t, h), dur: h.dur || 30 })), ...td.map(x => ({ id: x.id, kind: 't', name: x.text, done: x.done, at: planAt(x.id, t), dur: x.dur || 30 }))];
}

function planDay() {
  const t = TODAY(), n = new Date(), items = planItems();
  const START = Math.max(TL0, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 15) * 15), END = 22 * 60;
  const busy = items.filter(i => i.at !== null && !i.done).map(i => [i.at, i.at + i.dur + 5]);          // already placed items stay where they are
  const rank = i => i.kind === 'h' ? (itemOf(i.id).ess ? 0 : 1) : 2;                                      // essentials, then habits, then to-dos
  const waiting = items.filter(i => i.at === null && !i.done).sort((a, b) => rank(a) - rank(b));
  const plan = S.plan[t] = S.plan[t] || {}; planBackup = JSON.parse(JSON.stringify(plan)); planRedo = null;
  let placed = 0, left = 0;
  waiting.forEach(i => {
    busy.sort((a, b) => a[0] - b[0]);
    let at = START, ok = false;
    for (const [s, e] of busy) { if (at + i.dur <= s) { ok = true; break; } at = Math.max(at, e); }
    if (!ok && at + i.dur <= END) ok = true;
    if (ok) { plan[i.id] = at; busy.push([at, at + i.dur + 5]); placed++; } else left++;
  });
  view = 'today'; tv = 'time'; save();
  toast(!waiting.length ? 'Everything is already planned' : placed ? 'Planned ' + placed + (placed === 1 ? ' item' : ' items') + (left ? ', ' + left + ' did not fit before 22:00' : '') : 'No free time left before 22:00');
}
function planUndo() { if (planBackup === null) return; planRedo = JSON.parse(JSON.stringify(S.plan[TODAY()] || {})); S.plan[TODAY()] = planBackup; planBackup = null; save(); toast('Plan undone'); }
function planRedoNow() { if (planRedo === null) return; planBackup = JSON.parse(JSON.stringify(S.plan[TODAY()] || {})); S.plan[TODAY()] = planRedo; planRedo = null; save(); toast('Plan restored'); }

/* ---- Now / Next ---- */
const fmtIn = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min';
function nowNext() {
  const n = new Date(), nm = n.getHours() * 60 + n.getMinutes(), all = planItems();
  const placed = all.filter(i => i.at !== null && !i.done).sort((a, b) => a.at - b.at);
  return { nm, now: placed.find(i => i.at <= nm && nm < i.at + i.dur), next: placed.find(i => i.at > nm), planned: all.some(i => i.at !== null), waiting: all.filter(i => i.at === null && !i.done).length };
}
function nowNextBar() {
  const { nm, now, next, planned, waiting } = nowNext();
  const act = i => i.kind === 'h' ? `data-act="tlh" data-h="${i.id}"` : `data-act="todo" data-t="${i.id}"`;
  const nowCell = now
    ? `<div class="nn-cell"><small>Now</small><b>${esc(now.name)}</b><small>until ${hhmm(now.at + now.dur)}, ${fmtIn(now.at + now.dur - nm)} left</small><div class="row" style="margin-top:.375rem"><button class="pri" ${act(now)}>Mark Done</button><button data-act="focusItem" data-id="${now.id}" data-dur="${now.dur}">Focus</button></div></div>`
    : `<div class="nn-cell"><small>Now</small><b>${next ? 'Free time' : planned ? 'Plan finished' : 'Nothing scheduled'}</b><small>${next ? 'until ' + hhmm(next.at) : ''}</small></div>`;
  const nextCell = next
    ? `<div class="nn-cell"><small>Next</small><b>${esc(next.name)}</b><small>at ${hhmm(next.at)}, in ${fmtIn(next.at - nm)}</small></div>`
    : `<div class="nn-cell"><small>Next</small><b>${planned ? 'Nothing else today' : 'Not planned yet'}</b><small>${planned ? '' : 'Plan My Day places your tasks in free time.'}</small></div>`;
  const btn = waiting ? `<button class="pri" data-act="planDay">Plan My Day (${waiting})</button>` : '';
  return `<div id="nnBar" class="nn card ${now ? 'active' : ''}">${nowCell}${nextCell}${btn}</div>`;
}
setInterval(() => { const el = document.getElementById('nnBar'); if (el && view === 'today' && !document.activeElement.matches('input,textarea')) el.outerHTML = nowNextBar(); }, 30000);
