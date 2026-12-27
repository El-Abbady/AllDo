// birthdays.js: the Birthdays tab. People repeat every year, so each birthday is entered once.

const PF0 = () => ({ id: null, name: '', month: new Date().getMonth() + 1, day: new Date().getDate(), year: '', note: '' });
let PF = PF0();                                                                          // the form draft

/* The next date (today included) on which this person has a birthday. Feb 29 falls on Feb 28 in other years. */
function bdNext(p, from = TODAY()) { let y = +from.slice(0, 4); for (;;) { const iso = isoYMD(y, p.month, Math.min(p.day, daysIn(y, p.month))); if (iso >= from) return iso; y++; } }
const bdAge = (p, iso) => p.year ? +iso.slice(0, 4) - p.year : 0;                       // the age they turn on that date (0 when the year is unknown)
function bdOn(iso) { const [y, m, d] = iso.split('-').map(Number); return S.people.filter(p => p.month === m && Math.min(p.day, daysIn(y, m)) === d); }
function bdUpcoming(n = 5) { return S.people.map(p => { const next = bdNext(p); return { p, next, days: untilDate(next), age: bdAge(p, next) }; }).sort((a, b) => a.days - b.days).slice(0, n); }
const bdColor = name => 'hsl(' + ([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360) + ' 48% 40%)';

function syncPF() { const n = $('#pName'), y = $('#pYear'), t = $('#pNote'); if (n) PF.name = n.value; if (y) PF.year = y.value; if (t) PF.note = t.value; }
function pfPick(field, v) { syncPF(); PF[field] = +v; if (field === 'month') PF.day = Math.min(PF.day, daysIn(2000, PF.month)); render(); }

function bdForm() {
  const mo = MONTHS.map((n, i) => ({ v: i + 1, l: n })), dy = Array.from({ length: daysIn(2000, PF.month) }, (_, i) => ({ v: i + 1, l: String(i + 1) }));
  return `<div class="form"><h2>${PF.id ? 'Edit Birthday' : 'Add Birthday'}</h2>
    <input id="pName" placeholder="Name" value="${esc(PF.name)}" maxlength="60" aria-label="Name">
    <div class="row"><div class="grow">${customSelect('pf-month', PF.month, mo)}</div><div style="width:6rem">${customSelect('pf-day', PF.day, dy)}</div></div>
    <input id="pYear" type="number" inputmode="numeric" placeholder="Birth year (optional, shows the age)" min="1900" max="${new Date().getFullYear()}" value="${esc(PF.year)}" aria-label="Birth year">
    <textarea id="pNote" rows="2" placeholder="Gift idea or note (optional)" aria-label="Gift idea or note">${esc(PF.note)}</textarea>
    <div class="row"><button class="pri grow" data-bd="save">${PF.id ? 'Save Changes' : 'Add Birthday'}</button>${PF.id ? '<button data-bd="cancel">Cancel</button>' : ''}</div></div>`;
}

function vBirthdays() {
  const list = bdUpcoming(9999).sort((a, b) => a.days - b.days || a.p.name.localeCompare(b.p.name)), first = list[0];
  const hero = first
    ? `<div class="card bd-hero"><div><small>Next birthday</small><div class="bd-big">${esc(first.p.name)}</div><small>${prettyDate(first.next)}${first.age ? ', turns ' + first.age : ''}</small></div><div class="bd-days"><b>${first.days === 0 ? 'Today' : first.days}</b><small>${first.days === 0 ? 'Happy birthday' : first.days === 1 ? 'day left' : 'days left'}</small></div></div>`
    : '<div class="card bd-hero"><div><b>No birthdays yet</b><small>Add the people you care about. Each birthday repeats every year and you get a reminder 7 days and 1 day before.</small></div></div>';
  const rows = list.map(({ p, days, age }) => `<article class="card bd-card ${days <= 7 ? 'soon' : ''}">
    <span class="badge" style="background:${bdColor(p.name)}" aria-hidden="true">${esc(p.name.trim()[0] || '?')}</span>
    <div class="grow"><b>${esc(p.name)}</b><small>${MONTHS[p.month - 1]} ${p.day}${p.year ? ', born ' + p.year + (age ? ', turns ' + age : '') : ''}</small>${p.note ? `<small class="note">${esc(p.note)}</small>` : ''}</div>
    <span class="chip ${days <= 7 ? 'warn' : ''}">${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days'}</span>
    <button class="x" data-bd="edit" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">\u270e</button>
    ${armed === 'p' + p.id ? `<button class="danger" style="min-height:1.75rem;padding:0 .5rem;font-size:.75rem" data-bd="del" data-id="${p.id}">Confirm</button>` : `<button class="x" data-bd="del" data-id="${p.id}" aria-label="Delete ${esc(p.name)}">\u00d7</button>`}
  </article>`).join('');
  return `<header><h1>Birthdays</h1><small>Enter each birthday once. It repeats every year.</small></header>
  <div class="two-col"><div>${hero}<div class="bd-list">${rows}</div></div><aside>${bdForm()}</aside></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-bd]'); if (!b) return;
  const a = b.dataset.bd, id = b.dataset.id;
  if (a === 'save') {
    syncPF(); const name = PF.name.trim(), yr = PF.year === '' ? 0 : +PF.year;
    if (!name) { toast('Type a name first'); return; }
    if (PF.day > daysIn(2000, PF.month)) { toast(MONTHS[PF.month - 1] + ' does not have ' + PF.day + ' days'); return; }
    if (PF.year !== '' && !(yr >= 1900 && yr <= new Date().getFullYear())) { toast('Enter a birth year between 1900 and this year, or leave it empty'); return; }
    const p = { id: PF.id || uid(), name, month: PF.month, day: PF.day, note: PF.note.trim() };
    if (yr) p.year = yr;
    const i = S.people.findIndex(x => x.id === p.id); if (i >= 0) S.people[i] = p; else S.people.push(p);
    PF = PF0(); save(); toast('Saved ' + name + '’s birthday');
  }
  else if (a === 'edit') { const p = S.people.find(x => x.id === id); if (p) PF = { id, name: p.name, month: p.month, day: p.day, year: p.year || '', note: p.note || '' }; }
  else if (a === 'cancel') PF = PF0();
  else if (a === 'del') { const k = 'p' + id; if (armed !== k) { armed = k; setTimeout(() => { if (armed === k) { armed = null; render(); } }, 4000); } else { armed = null; S.people = S.people.filter(x => x.id !== id); save(); } }
  render();
});
