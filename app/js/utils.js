// utils.js: Small helpers: dates, text escaping, icons, toast message.

const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
const shift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const TODAY = () => iso(new Date());
const TOMORROW = () => iso(shift(new Date(), 1));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ALARM_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 4 3 6M19 4l2 2"/></svg>';
const CLOCK_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const FACE_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><line x1="9" y1="9.5" x2="9.01" y2="9.5" stroke-width="2.4"/><line x1="15" y1="9.5" x2="15.01" y2="9.5" stroke-width="2.4"/></svg>';
const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const weekStart = d => shift(d, -((d.getDay() + 6) % 7));
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
/* --- 4. ALARM TAB (FIXED SLEEP | WAKE UP + OTHER SECTIONS) --- */
const DN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], ORD = [1, 2, 3, 4, 5, 6, 0];
const rng = (a, d) => hhmm(a) + ' to ' + hhmm(Math.min(1440, a + d));
const toMin = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 5000); }
