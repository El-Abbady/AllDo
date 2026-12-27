// subscriptions.js: the Subscriptions tab: what you pay, when it renews, and Mark Renewed.

const SUB_CATS = [{ v: 'streaming', l: 'Streaming' }, { v: 'music', l: 'Music' }, { v: 'cloud', l: 'Cloud storage' }, { v: 'software', l: 'Software' }, { v: 'gaming', l: 'Gaming' }, { v: 'news', l: 'News and reading' }, { v: 'fitness', l: 'Health and fitness' }, { v: 'shopping', l: 'Shopping' }, { v: 'utilities', l: 'Utilities' }, { v: 'other', l: 'Other' }];
const SUB_COLORS = { streaming: '#c2373d', music: '#1f8a57', cloud: '#3e63dd', software: '#8e4ec6', gaming: '#c75a0b', news: '#7d6b50', fitness: '#0f8577', shopping: '#b8327f', utilities: '#566a75', other: '#5f6873' };
const SUB_CUR = ['USD', 'EUR', 'GBP', 'EGP', 'SAR', 'AED', 'KWD', 'QAR', 'CAD', 'AUD', 'JPY', 'INR', 'TRY', 'CNY'].map(c => ({ v: c, l: c }));
const SUB_CYC = [{ v: 'weekly', l: 'Weekly' }, { v: 'monthly', l: 'Monthly' }, { v: 'yearly', l: 'Yearly' }];
const SF0 = () => ({ id: null, name: '', cost: '', cur: S.subCur || 'USD', cycle: 'monthly', next: TODAY(), cat: 'streaming' });
let SF = SF0();                                                                          // the form draft

/* The next billing date after one more cycle. Month-end dates keep their day (Jan 31, Feb 28, Mar 31). */
function subAdvance(s) {
  const [y, m, d] = s.next.split('-').map(Number), day = s.day || d;
  if (s.cycle === 'weekly') return addDays(s.next, 7);
  if (s.cycle === 'yearly') return isoYMD(y + 1, m, Math.min(day, daysIn(y + 1, m)));
  const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1; return isoYMD(ny, nm, Math.min(day, daysIn(ny, nm)));
}
const subMonthly = s => s.cycle === 'weekly' ? s.cost * 52 / 12 : s.cycle === 'yearly' ? s.cost / 12 : s.cost;
const subYearly = s => s.cycle === 'weekly' ? s.cost * 52 : s.cycle === 'yearly' ? s.cost : s.cost * 12;
const subActive = s => s.active !== false;
const cycleWord = c => c === 'weekly' ? 'week' : c === 'yearly' ? 'year' : 'month';

function syncSF() { const n = $('#sName'), c = $('#sCost'), d = $('#sNext'); if (n) SF.name = n.value; if (c) SF.cost = c.value; if (d && d.value) SF.next = d.value; }
function sfPick(field, v) { syncSF(); SF[field] = v; render(); }

function subForm() {
  return `<div class="form"><h2>${SF.id ? 'Edit Subscription' : 'Add Subscription'}</h2>
    <input id="sName" placeholder="Service name (Netflix, Spotify, iCloud)" value="${esc(SF.name)}" maxlength="60" aria-label="Service name">
    <div class="row"><input id="sCost" class="grow" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Cost" value="${esc(SF.cost)}" aria-label="Cost"><div style="width:6.5rem">${customSelect('sf-cur', SF.cur, SUB_CUR)}</div></div>
    <div style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)"><span>Billing cycle</span>${customSelect('sf-cycle', SF.cycle, SUB_CYC)}</div>
    <label style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)"><span>Next renewal date</span><input id="sNext" type="date" value="${esc(SF.next)}"></label>
    <div style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)"><span>Category</span>${customSelect('sf-cat', SF.cat, SUB_CATS)}</div>
    <div class="row"><button class="pri grow" data-sb="save">${SF.id ? 'Save Changes' : 'Add Subscription'}</button>${SF.id ? '<button data-sb="cancel">Cancel</button>' : ''}</div></div>`;
}

function vSubs() {
  const list = [...S.subs].sort((a, b) => (!subActive(a) - !subActive(b)) || a.next.localeCompare(b.next) || a.name.localeCompare(b.name));
  const tot = {}; S.subs.filter(subActive).forEach(s => { const t = tot[s.cur] = tot[s.cur] || { m: 0, y: 0 }; t.m += subMonthly(s); t.y += subYearly(s); });
  const nAct = S.subs.filter(subActive).length, nPaused = S.subs.length - nAct, nextDue = list.find(subActive);
  const cols = Object.entries(tot).map(([cur, t]) => `<div class="spend-col"><small>${esc(cur)}</small><div class="spend-row"><div><small>Per month</small><b class="spend-big">${esc(money(t.m, cur))}</b></div><div><small>Per year</small><b class="spend-big">${esc(money(t.y, cur))}</b></div></div></div>`).join('');
  const summary = `<div class="card spend"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h2>Total Spend</h2><small>${nAct} active${nPaused ? ', ' + nPaused + ' paused' : ''}${nextDue ? ', next: ' + esc(nextDue.name) + ' ' + inText(untilDate(nextDue.next)) : ''}</small></div>${cols || '<small>Add your subscriptions to see what they cost each month and each year.</small>'}${Object.keys(tot).length > 1 ? '<small>Different currencies are shown separately.</small>' : ''}</div>`;
  const rows = list.map(s => {
    const d = untilDate(s.next), on = subActive(s), cat = (SUB_CATS.find(c => c.v === s.cat) || SUB_CATS[9]).l;
    const chip = !on ? '<span class="chip">Paused</span>' : d < 0 ? '<span class="chip no">Overdue</span>' : d <= 3 ? '<span class="chip warn">Due soon</span>' : '';
    return `<article class="card sub-card ${on ? '' : 'paused'}">
      <span class="badge" style="background:${SUB_COLORS[s.cat] || SUB_COLORS.other}" aria-hidden="true">${esc(s.name.trim()[0] || '?')}</span>
      <div class="grow"><b>${esc(s.name)}</b><small>${esc(money(s.cost, s.cur))} per ${cycleWord(s.cycle)}, ${esc(cat)}</small><small>${on ? 'Renews ' + prettyDate(s.next) + ', ' + inText(d) : 'Not renewing while paused'}${s.lastPaid ? ', last renewed ' + prettyDate(s.lastPaid) : ''}</small></div>
      ${chip}${on ? `<button class="${d <= 3 ? 'pri ' : ''}sub-renew" data-sb="renew" data-id="${s.id}">Mark Renewed</button>` : ''}
      <input type="checkbox" class="sw" data-sb="toggle" data-id="${s.id}" role="switch" aria-label="${esc(s.name)} is active" ${on ? 'checked' : ''}>
      <button class="x" data-sb="edit" data-id="${s.id}" aria-label="Edit ${esc(s.name)}">\u270e</button>
      ${armed === 's' + s.id ? `<button class="danger" style="min-height:1.75rem;padding:0 .5rem;font-size:.75rem" data-sb="del" data-id="${s.id}">Confirm</button>` : `<button class="x" data-sb="del" data-id="${s.id}" aria-label="Delete ${esc(s.name)}">\u00d7</button>`}
    </article>`;
  }).join('') || '<p class="empty">No subscriptions yet. Add one with the form.</p>';
  return `<header><h1>Subscriptions</h1><small>Reminders arrive 3 days and 1 day before each renewal, so you can decide whether to pay or cancel.</small></header>
  <div class="two-col"><div>${summary}<div class="sub-list">${rows}</div></div><aside>${subForm()}</aside></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-sb]'); if (!b) return;
  const a = b.dataset.sb, id = b.dataset.id, s = S.subs.find(x => x.id === id);
  if (a === 'save') {
    syncSF(); const name = SF.name.trim(), cost = parseFloat(SF.cost);
    if (!name) { toast('Type the service name first'); return; }
    if (!(cost >= 0)) { toast('Enter the cost, for example 9.99'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(SF.next)) { toast('Choose the next renewal date'); return; }
    const o = { id: SF.id || uid(), name, cost, cur: SF.cur, cycle: SF.cycle, next: SF.next, day: +SF.next.slice(8), cat: SF.cat, active: true };
    const i = S.subs.findIndex(x => x.id === o.id); if (i >= 0) S.subs[i] = { ...S.subs[i], ...o, active: S.subs[i].active }; else S.subs.push(o);
    S.subCur = SF.cur; SF = SF0(); save(); toast('Saved ' + name);
  }
  else if (a === 'edit' && s) SF = { id, name: s.name, cost: String(s.cost), cur: s.cur, cycle: s.cycle, next: s.next, cat: s.cat };
  else if (a === 'cancel') SF = SF0();
  else if (a === 'renew' && s) { s.lastPaid = TODAY(); s.next = subAdvance(s); save(); toast(s.name + ' renewed. Next payment ' + prettyDate(s.next)); }
  else if (a === 'toggle' && s) { s.active = !subActive(s); save(); }
  else if (a === 'del') { const k = 's' + id; if (armed !== k) { armed = k; setTimeout(() => { if (armed === k) { armed = null; render(); } }, 4000); } else { armed = null; S.subs = S.subs.filter(x => x.id !== id); save(); } }
  render();
});
