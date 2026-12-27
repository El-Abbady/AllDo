// habits.js: Habits tab: heatmap, charts, habit cards.

/* --- 2. HABITS TAB --- */
function calendar(h) {
  const y = cal.getFullYear(), m = cal.getMonth(), start = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate();
  let c = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<b>${x}</b>`).join('') + '<span></span>'.repeat(start);
  for (let d = 1; d <= len; d++) { const k = iso(new Date(y, m, d)); c += `<span class="d ${isDone(h, k) ? 'on' : S.bad[k] ? 'prot' : ''} ${k === TODAY() ? 'now' : ''}" ${k <= TODAY() ? 'data-act="day" role="button"' : ''} data-h="${h.id}" data-d="${k}">${d}</span>`; }
  return `<div class="calh"><button class="icon-btn" data-act="prev" aria-label="Previous month">‹</button><b>${cal.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button class="icon-btn" data-act="next" aria-label="Next month">›</button></div><div class="cal">${c}</div><small>Click a day to toggle completion.</small>`;
}
function heatLabeled(h) {
  const start = shift(weekStart(new Date()), -364), now = TODAY(); let c = '';
  const months = [];
  for (let w = 0; w < 53; w++) {
    const dt = shift(start, w * 7);
    const mName = dt.toLocaleDateString(undefined, { month: 'short' });
    if (!months.length || months[months.length - 1] !== mName) months.push(mName);
  }
  for (let i = 0; i < 371; i++) {
    const k = iso(shift(start, i)); if (k > now) { c += '<i style="visibility:hidden"></i>'; continue; }
    const p = h ? +isDone(h, k) : S.habits.length ? S.habits.filter(x => isDone(x, k)).length / S.habits.length : 0;
    const isBad = !!S.bad[k];
    let st = '';
    if (isBad && p > 0) {
      st = `background:var(--acc);opacity:${(0.35 + 0.65 * p).toFixed(2)};box-shadow:inset 0 0 0 2px var(--hot)`;
    } else if (isBad) {
      st = 'background:var(--hot)';
    } else if (p > 0) {
      st = `background:var(--acc);opacity:${(0.25 + 0.75 * p).toFixed(2)}`;
    }
    c += `<i style="${st}" title="${k}${isBad ? ' (Bad Day)' : ''}"></i>`;
  }
  return `<div class="hscroll" data-hscroll="heat">
    <div class="heat-inner">
      <div class="heat-months">${months.map(m => `<span>${m}</span>`).join('')}</div>
      <div class="heat" role="img" aria-label="Past year of completed days">${c}</div>
    </div>
  </div>`;
}
function vHabits() {
  const days = [...Array(14)].map((_, i) => iso(shift(new Date(), i - 13)));
  const bars = days.map(d => {
    const n = S.habits.filter(h => isDone(h, d)).length, p = S.habits.length ? n / S.habits.length : 0;
    const barColor = S.bad[d] ? 'background:var(--hot)' : '';
    return `<div class="col"><div class="bw"><i style="height:${Math.max(4, p * 100)}%;${barColor}"></i></div><small>${+d.slice(8)}</small></div>`;
  }).join('');
  const h = S.habits.find(x => x.id === sel);

  const sortedByStreak = [...S.habits].sort((a, b) => best(b) - best(a));
  const longest = sortedByStreak[0];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  S.habits.forEach(hab => Object.keys(hab.log).forEach(k => { if (isDone(hab, k)) dayCounts[new Date(k + 'T12:00').getDay()]++; }));
  const bestDayIdx = dayCounts.indexOf(Math.max(...dayCounts));
  const bestDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][bestDayIdx];
  const totalFocusHrs = (S.focus.reduce((a, f) => a + f.m, 0) / 60).toFixed(1);

  const last7 = [...Array(7)].map((_, i) => shift(new Date(), i - 6));

  const habitCards = S.habits.map(x => {
    const isSel = h && h.id === x.id;
    const dots = last7.map(dt => {
      const k = iso(dt), dDone = isDone(x, k), dBad = !dDone && S.bad[k];
      return `<span><i class="${dDone ? 'on' : dBad ? 'bad' : ''}"></i>${DN[dt.getDay()][0]}</span>`;
    }).join('');
    return `<article class="card hcard ${isSel ? 'sel' : ''}" data-act="pick" data-h="${x.id}">
      <div class="row">
        <div class="grow">
          <b>${esc(x.name)}</b>
          <small>${isBad(x) ? 'Bad habit, avoid' : `${wkly(x) ? ORD.filter(d => x.days.includes(d)).map(d => DN[d]).join(' ') : 'Every day'} &bull; ${x.dur || 30} min${x.items.length ? ` &bull; ${x.items.length} steps` : ''}`}</small>
        </div>
        <button class="icon-btn" data-act="editHabitDrawer" data-h="${x.id}" title="Edit habit" aria-label="Edit ${esc(x.name)}">✎</button>
      </div>
      <div class="hcard-metrics">
        <div><b>${streak(x)}d</b><small>Current</small></div>
        <div><b>${best(x)}d</b><small>Best</small></div>
        <div><b>${rate(x)}%</b><small>30-Day</small></div>
      </div>
      <div class="dots7">${dots}</div>
    </article>`;
  }).join('');

  const inspector = h ? `<div class="card" style="padding:1.25rem;margin-top:1.5rem">
    <div class="row" style="margin-bottom:.75rem;flex-wrap:wrap">
      <div class="grow"><h2>${esc(h.name)} — Calendar & Log</h2><small>Click dates below to back-fill or unmark completions.</small></div>
      <button data-act="editHabitDrawer" data-h="${h.id}">Edit Settings</button>
      <button data-act="pick" data-h="all">Show All</button>
    </div>
    ${calendar(h)}
  </div>` : '';

  return `<header class="hero-bar">
    <div><h1>Habits</h1><small>Track consistency, streaks, and daily routines.</small></div>
    <button class="pri" data-act="openNewHabit">+ New Habit</button>
  </header>
  <div class="hab-layout">
    <div>
      <div class="analytics-stack">
        <div class="card" style="padding:1.125rem">
          <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem">
            <h2>Past Year ${h ? `(${esc(h.name)})` : '(All Habits)'}</h2>
            <div class="row" style="gap:.75rem;font-size:.75rem;color:var(--mu)">
              <span class="row" style="gap:.25rem">Less <i style="width:10px;height:10px;border-radius:2px;background:var(--bd);display:inline-block"></i><i style="width:10px;height:10px;border-radius:2px;background:var(--acc);opacity:.4;display:inline-block"></i><i style="width:10px;height:10px;border-radius:2px;background:var(--acc);opacity:.7;display:inline-block"></i><i style="width:10px;height:10px;border-radius:2px;background:var(--acc);display:inline-block"></i> More</span>
              <span class="row" style="gap:.3rem"><i style="width:10px;height:10px;border-radius:2px;background:var(--hot);display:inline-block"></i>Bad Day</span>
            </div>
          </div>
          ${heatLabeled(h)}
        </div>

        <div class="card" style="padding:1.125rem">
          <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.35rem">
            <h2>Last 14 Days</h2>
            <small>Daily completion rate</small>
          </div>
          <div class="hscroll" data-hscroll="bars">
            <div class="chart" role="img" aria-label="Share of habits completed each day">${bars}</div>
          </div>
        </div>
      </div>

      <div class="sec-hdr">
        <h2>Your Habits (${S.habits.length})</h2>
        ${h ? `<button data-act="pick" data-h="all" style="min-height:1.875rem;font-size:.8125rem">Clear Filter</button>` : '<small>Click a card to filter heatmap & edit</small>'}
      </div>
      <div class="hab-grid">${habitCards || '<p class="empty">No habits yet. Click + New Habit to start.</p>'}</div>
      ${inspector}
    </div>

    <aside>
      <div class="card lb-card">
        <h2>Streak & Focus Insights</h2>
        <div class="lb-stat"><span class="muted">Longest Streak</span><b>${longest ? `${longest.name} (${best(longest)}d)` : '—'}</b></div>
        <div class="lb-stat"><span class="muted">Best Day of Week</span><b>${Math.max(...dayCounts) > 0 ? bestDayName : '—'}</b></div>
        <div class="lb-stat"><span class="muted">Total Focus Logged</span><b>${totalFocusHrs} hrs</b></div>
        <div>
          <div class="h-group-title" style="margin-top:.5rem">Habit Leaderboard</div>
          ${sortedByStreak.map((x, idx) => `<div class="lb-row"><span>${idx + 1}. ${esc(x.name)}</span><b>${streak(x)}d <small style="display:inline">(best ${best(x)}d)</small></b></div>`).join('') || '<small>No habits yet</small>'}
        </div>
      </div>
    </aside>
  </div>`;
}
