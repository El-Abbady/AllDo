// daymath.js: date helpers for birthdays, subscriptions and reminders. Dates are text like 2026-12-13.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const daysIn = (y, m) => new Date(y, m, 0).getDate();                                   // m is 1 to 12
const isoYMD = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
const addDays = (iso, n) => (d => isoYMD(d.getFullYear(), d.getMonth() + 1, d.getDate()))(new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
const untilDate = iso => daysBetween(TODAY(), iso);                                      // days from today (negative = in the past)
const prettyDate = iso => new Date(iso + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const inText = d => d === 0 ? 'today' : d === 1 ? 'tomorrow' : d === -1 ? 'yesterday' : d < 0 ? (-d) + ' days ago' : 'in ' + d + ' days';
function money(n, cur) { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(n); } catch (e) { return cur + ' ' + (+n).toFixed(2); } }
