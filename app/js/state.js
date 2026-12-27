// state.js: Saved data (localStorage), starter data, migrations and the screen state variables.

const KEY = 'daily-todo-habits-v2';

/* Color theme. The last one chosen on this device wins (also on the sign in screen); new devices start with DEFAULT_THEME. */
const DEFAULT_THEME = 'indigo';
function themeNow() { let t = null; try { t = localStorage.getItem('alldo-theme'); } catch (e) {} const ok = x => ['indigo', 'blue', 'palladian'].includes(x); return ok(t) ? t : (S && ok(S.theme) ? S.theme : DEFAULT_THEME); }
function setTheme(t) { try { localStorage.setItem('alldo-theme', t); } catch (e) {} S.theme = t; document.documentElement.dataset.theme = t; }
function seed() {
  const s = seed0(), [m, r, c] = s.habits, ago = n => iso(shift(new Date(), -n));
  r.after = m.id;
  c.items[0].since = ago(45); c.items[0].slips = [ago(11)];
  c.items[1].since = ago(25); c.items[1].slips = [ago(9), ago(3)];
  return s;
}
function seed0() {
  const mk = (name, emoji, items, rem, p, goal = 7, ess = false) => {
    const h = { id: uid(), name, emoji, rem, goal, ess, log: {}, items: items.map(t => ({ id: uid(), text: t.replace(/^!/, ''), dont: t[0] === '!', since: iso(shift(new Date(), -30)), slips: [] })) };
    for (let i = 1; i <= 45; i++) if (i < 6 || Math.sin(i * p) > -0.4) h.log[iso(shift(new Date(), -i))] = { d: 1, i: Object.fromEntries(h.items.map(x => [x.id, 1])) };
    return h;
  };
  const t = TODAY(), y = iso(shift(new Date(), -1));
  return {
    habits: [
      mk('Morning routine', '☀️', ['Drink a glass of water', 'Stretch for 5 minutes', '!No phone for the first 30 minutes'], '07:30', 1.7, 7, true),
      mk('Read 20 minutes', '📖', [], '21:00', 2.3, 7, true),
      mk('Cut the sugar', '🍬', ['!No soda', '!No dessert after dinner'], '', 1.1),
      mk('Gym', '🏋️', [], '18:00', 0.9, 3)
    ],
    todos: [
      { id: uid(), text: 'Reply to Sara’s email', done: false },
      { id: uid(), text: 'Buy printer paper', done: false },
      { id: uid(), text: 'Book dentist', done: true, doneAt: t },
      { id: uid(), text: 'Pay electricity bill', done: true, doneAt: y }
    ],
    sent: {}, bad: {}
  };
}
function load() { try { const r = localStorage.getItem(storeKey()); if (r) return JSON.parse(r); } catch (e) {} return cloudOn() ? {} : seed(); }   // with accounts, a new device starts empty and fills from the cloud
let S = load();

/* Fills in anything missing, so older or imported data always has the right shape. */
function normalize() {
S.habits = S.habits || []; S.todos = S.todos || [];
S.people = S.people || []; S.subs = S.subs || [];
S.alarmSound = S.alarmSound || 'beep'; if (S.alarmVol === undefined) S.alarmVol = 70;
S.sent = S.sent || {};
S.bad = S.bad || {};
S.focus = S.focus || [];
S.alarms = S.alarms || [];
S.plan = S.plan || {};
S.lists = S.lists || [{ id: 'q', name: 'Quick' }];
S.collapsed = S.collapsed || {};
S.notes = S.notes || {};
S.sleepLink = S.sleepLink || '';
if (!['indigo', 'blue', 'palladian'].includes(S.theme)) S.theme = 'indigo';
S.alarms.forEach(a => { a.snooze = a.snooze === true ? 10 : (+a.snooze || 0); });
S.habits.forEach(h => { if (!h.days) h.days = h.goal < 7 ? [1, 3, 5, 2, 4, 6, 0].slice(0, h.goal).sort() : []; });
/* Ensure fixed Sleep & Wake Up alarms exist once */
if (!S.alarms.some(a => a.fixed === 'sleep')) {
  S.alarms.push({ id: 'fixed-sleep', fixed: 'sleep', time: '23:00', label: 'Sleep', days: [0, 1, 2, 3, 4, 5, 6], snooze: 0, on: false, last: '' });
}
if (!S.alarms.some(a => a.fixed === 'wake')) {
  S.alarms.push({ id: 'fixed-wake', fixed: 'wake', time: '07:00', label: 'Wake Up', days: [0, 1, 2, 3, 4, 5, 6], snooze: 10, on: false, last: '' });
}
}
normalize();
document.documentElement.dataset.theme = themeNow();

function save() { try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {} if (typeof cloudChanged === 'function') cloudChanged(); }
let view = 'today', sel = null, cal = new Date(), editId = null, hcal = new Date(), hsel = TODAY();
let showNewList = false, showCalNewList = false, habitDrawer = false, showSettings = false;
let HD = { name: '', items: '', after: '', dur: 30, rem: '' };  // draft of the habit drawer
let calRem = { 'cal-q': '09:00' };
let tv = 'list', drag = null, NH = [], armed = null, sw = null, editList = null, focusL = null, tcal = new Date();
