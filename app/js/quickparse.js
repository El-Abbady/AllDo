// quickparse.js: turns a typed sentence into a to-do with date, time, length and list.
//   "call Sara tomorrow 6pm for 30m #Work"  ->  text "call Sara", due tomorrow, at 18:00, 30 minutes, list Work
// Pure code (no screen, no saved data), so the small quick-add window can use it too.

const QP_WD = 'mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?';
const QP_MO = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const qpHM = (h, m) => String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
const qpDate = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const qpAdd = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function parseQuick(input, now = new Date(), listNames = []) {
  let s = ' ' + String(input || '').trim() + ' ';
  const out = { text: '', dueDate: '', timeAt: '', dur: 0, listName: '' };
  const take = (re, fn) => { const m = s.match(re); if (!m) return false; fn(m); s = s.replace(re, ' '); return true; };
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let due = null;

  take(/\s#([\p{L}\p{N}_-]+)(?=\s)/u, m => { const w = m[1].replace(/_/g, ' '); out.listName = listNames.find(n => n.toLowerCase() === w.toLowerCase()) || w; });
  take(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s?(hours?|hrs?|h|minutes?|mins?|m)(?=\s)/i, m => { const n = parseFloat(m[1]); out.dur = Math.max(5, Math.round(/^h/i.test(m[2]) ? n * 60 : n)); });

  take(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)(?=\s)/i, m => { let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; out.timeAt = qpHM(h, +(m[2] || 0)); })
    || take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, m => { out.timeAt = qpHM(+m[1], +m[2]); })
    || take(/\s(noon|midday|midnight)(?=\s)/i, m => { out.timeAt = /midnight/i.test(m[1]) ? '00:00' : '12:00'; })
    || take(/\sat\s+(\d{1,2})(?=\s)/i, m => { let h = +m[1]; if (h > 23) return; if (h >= 1 && h <= 7) h += 12; out.timeAt = qpHM(h, 0); });   // "at 6" means 6 in the evening, "at 9" means 9 in the morning

  take(/\s(?:on\s+)?(\d{4})-(\d{2})-(\d{2})(?=\s)/, m => { due = new Date(+m[1], +m[2] - 1, +m[3]); })
    || take(/\sday after tomorrow(?=\s)/i, () => { due = qpAdd(today, 2); })
    || take(/\s(?:tomorrow|tmrw|tmr)(?=\s)/i, () => { due = qpAdd(today, 1); })
    || take(/\s(?:today|tonight)(?=\s)/i, () => { due = today; })
    || take(/\sin\s+(\d+)\s+(days?|weeks?)(?=\s)/i, m => { due = qpAdd(today, +m[1] * (/^w/i.test(m[2]) ? 7 : 1)); })
    || take(new RegExp('\\s(?:on\\s+|next\\s+)?(' + QP_WD + ')(?=\\s)', 'i'), m => { const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[1].slice(0, 3).toLowerCase()); due = qpAdd(today, ((wd - today.getDay() + 7) % 7) || 7); })
    || take(new RegExp('\\s(?:on\\s+)?(' + QP_MO + ')\\s+(\\d{1,2})(?=\\s)', 'i'), m => { const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1].slice(0, 3).toLowerCase()); due = new Date(today.getFullYear(), mi, +m[2]); if (due < today) due = new Date(today.getFullYear() + 1, mi, +m[2]); })
    || take(new RegExp('\\s(?:on\\s+)?(\\d{1,2})\\s+(' + QP_MO + ')(?=\\s)', 'i'), m => { const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[2].slice(0, 3).toLowerCase()); due = new Date(today.getFullYear(), mi, +m[1]); if (due < today) due = new Date(today.getFullYear() + 1, mi, +m[1]); });

  if (out.timeAt && !due) { const [h, mi] = out.timeAt.split(':').map(Number); due = h * 60 + mi > now.getHours() * 60 + now.getMinutes() ? today : qpAdd(today, 1); }
  if (due) out.dueDate = qpDate(due);
  for (let i = 0; i < 2; i++) s = s.replace(/\s+(at|on|by|for|due|in|next)\s*$/i, ' ');
  out.text = s.replace(/\s+/g, ' ').trim();
  return out;
}

/* A short description of what was understood, shown while typing. */
function describeQuick(input, now = new Date()) {
  const p = parseQuick(input, now), bits = [];
  if (p.dueDate) bits.push(p.dueDate === qpDate(now) ? 'Today' : p.dueDate === qpDate(qpAdd(now, 1)) ? 'Tomorrow' : new Date(p.dueDate + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }));
  if (p.timeAt) bits.push(p.timeAt);
  if (p.dur) bits.push(p.dur + ' min');
  if (p.listName) bits.push('List ' + p.listName);
  return bits.join(', ');
}
