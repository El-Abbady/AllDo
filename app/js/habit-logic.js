// habit-logic.js: Habit rules: done checks, streaks, slips, history day info and wipe.

const slipped = (i, d) => i.dont && (i.slips || []).includes(d);
const checked = (h, d) => { const e = h.log[d] || {}; return h.items.filter(i => (e.i && e.i[i.id]) || slipped(i, d)).length; };
const isBad = h => h.kind === 'bad';   // a bad habit: the goal is not to do it at all
const isDone = (h, d) => { if (isBad(h)) return d >= (h.since || TODAY()) && d <= TODAY() && !(h.slips || []).includes(d);   // a clean day
  const e = h.log[d]; if (!e) return false; return h.items.length ? checked(h, d) === h.items.length : !!e.d; };
const wkly = h => !!(h.days && h.days.length);
const isSched = (h, d) => isBad(h) || !wkly(h) || h.days.includes(d.getDay());
const unit = () => 'day';
function streak(h) {
  if (isBad(h)) return runs(h).cur;                 // full days since the last slip
  let d = new Date(), n = 0; if (!isDone(h, iso(d))) d = shift(d, -1);
  for (let i = 0; i < 4000; i++, d = shift(d, -1)) { const k = iso(d); if (isDone(h, k)) n++; else if (isSched(h, d) && !S.bad[k]) break; }
  return n;
}
function best(h) {
  if (isBad(h)) return runs(h).best;
  let b = 0, c = 0;
  for (let i = 364; i >= 0; i--) { const d = shift(new Date(), -i), k = iso(d); if (isDone(h, k)) b = Math.max(b, ++c); else if (isSched(h, d) && !S.bad[k]) c = 0; }
  return b;
}
const locked = (h, t) => { const p = S.habits.find(x => x.id === h.after); return !!p && !isDone(p, t); };
function runs(i) {
  const s = [...(i.slips || [])].sort(), pts = [i.since, ...s, TODAY()]; let b = 0;
  for (let j = 1; j < pts.length; j++) b = Math.max(b, daysBetween(pts[j - 1], pts[j]));
  return { cur: daysBetween(s.length ? s[s.length - 1] : i.since, TODAY()), best: b, n: s.filter(d => daysBetween(d, TODAY()) < 30).length };
}
const rate = h => Math.round([...Array(30)].filter((_, i) => isDone(h, iso(shift(new Date(), -i)))).length / 30 * 100);
/* --- 3. CALENDAR TAB --- */
const dayInfo = d => ({ hs: S.habits.filter(h => isDone(h, d)), ts: S.todos.filter(x => x.done && x.doneAt === d), fs: S.focus.filter(f => f.d === d) });
function wipe(d) {
  const all = d === null, hit = k => all || k === d;
  S.habits.forEach(h => { Object.keys(h.log).forEach(k => { if (hit(k)) delete h.log[k]; }); h.items.forEach(i => { i.slips = (i.slips || []).filter(k => !hit(k)); }); });
  S.todos = S.todos.filter(x => !(x.done && hit(x.doneAt)) && !(x.dueDate && hit(x.dueDate)));
  S.lists = S.lists.filter(l => !(l.date && hit(l.date)));
  S.focus = S.focus.filter(f => !hit(f.d));
  Object.keys(S.bad).forEach(k => { if (hit(k)) delete S.bad[k]; });
  if (all) S.notes = {}; else delete S.notes[d];
  save(); toast(all ? 'Calendar data cleared' : 'Day cleared');
}
const itemOf = id => S.habits.find(x => x.id === id) || S.todos.find(x => x.id === id);
