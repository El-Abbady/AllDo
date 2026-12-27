// reminders.js: birthday reminders (7 days and 1 day before), subscription reminders (3 days and 1 day before),
// and the banners on Today. Reminders go out from the time set in Settings (09:00 unless changed).
// If the app was closed at that moment, the reminder is sent when it opens. Each reminder is sent only once.

function checkDateReminders() {
  if (cloudOn() && !sessionGet()) return;                                  // signed out: nothing to remind about
  const now = new Date(); if (now.getHours() * 60 + now.getMinutes() < toMin(S.remindAt || '09:00')) return;
  const msgs = [], send = (key, msg) => { if (S.sent[key]) return; S.sent[key] = TODAY(); msgs.push(msg); };
  Object.keys(S.sent).forEach(k => { if (/^(b7|b1|s3|s1):/.test(k) && daysBetween(S.sent[k], TODAY()) > 60) delete S.sent[k]; });
  S.people.forEach(p => {
    const next = bdNext(p), d = untilDate(next), age = bdAge(p, next), y = next.slice(0, 4), turns = age ? ' (turns ' + age + ')' : '', note = p.note ? '. ' + p.note : '';
    if (d >= 2 && d <= 7) send('b7:' + p.id + ':' + y, p.name + '’s birthday is in ' + d + ' days' + turns + note);
    if (d >= 0 && d <= 1) send('b1:' + p.id + ':' + y, p.name + '’s birthday is ' + (d === 0 ? 'today' : 'tomorrow') + turns + note);
  });
  S.subs.filter(subActive).forEach(s => {
    const d = untilDate(s.next), cost = money(s.cost, s.cur);
    if (d >= 2 && d <= 3) send('s3:' + s.id + ':' + s.next, s.name + ' renews in ' + d + ' days (' + cost + '). Pay or cancel?');
    if (d >= 0 && d <= 1) send('s1:' + s.id + ':' + s.next, s.name + ' renews ' + (d === 0 ? 'today' : 'tomorrow') + ' (' + cost + '). Pay or cancel?');
  });
  if (!msgs.length) return;
  save(); toast(msgs[0] + (msgs.length > 1 ? ' (+' + (msgs.length - 1) + ' more)' : ''));
  msgs.forEach(m => { try { window.desktop && window.desktop.notify('AllDo reminder', m); } catch (e) {} });
}
setInterval(checkDateReminders, 20000);
setTimeout(checkDateReminders, 3000);

/* Today: birthdays in the next 7 days, and subscriptions due in the next 3 days or overdue. */
function dateBanners() {
  const gift = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>';
  const card = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>';
  const b = bdUpcoming(20).filter(x => x.days <= 7), s = S.subs.filter(x => subActive(x) && untilDate(x.next) <= 3).sort((p, q) => p.next.localeCompare(q.next));
  const bt = b.map(x => esc(x.p.name) + ' ' + inText(x.days) + (x.age ? ' (turns ' + x.age + ')' : '')).join(', ');
  const st = s.map(x => esc(x.name) + ' ' + inText(untilDate(x.next)) + ' (' + esc(money(x.cost, x.cur)) + ')').join(', ');
  const row = (icon, label, text, tab, btn) => `<div class="tmr-banner"><div class="row" style="gap:.625rem">${icon}<div><b>${label}</b> ${text}</div></div><button style="min-height:1.875rem;font-size:.8125rem" data-act="tab" data-v="${tab}">${btn}</button></div>`;
  return (b.length ? row(gift, b[0].days === 0 ? 'Birthday today:' : 'Birthdays:', bt, 'birthdays', 'View') : '') + (s.length ? row(card, 'Renewing soon:', st, 'subscriptions', 'Review') : '');
}

/* Calendar: what is coming up, and the birthday / renewal sections of a selected day. */
function calUpcoming() {
  const items = [...bdUpcoming(30).filter(x => x.days <= 30).map(x => ({ d: x.next, days: x.days, k: 'b', t: x.p.name + (x.age ? ' turns ' + x.age : '') })),
    ...S.subs.filter(s => subActive(s) && untilDate(s.next) <= 14 && untilDate(s.next) >= -7).map(s => ({ d: s.next, days: untilDate(s.next), k: 'r', t: s.name + ' ' + money(s.cost, s.cur) }))].sort((a, b) => a.days - b.days).slice(0, 8);
  if (!items.length) return '';
  return `<div class="card up-strip"><small>Coming up</small><div class="up-chips">${items.map(i => `<button class="up-chip ${i.k}" data-act="mday" data-d="${i.d}"><i></i><span>${esc(i.t)}</span><small>${inText(i.days)}</small></button>`).join('')}</div></div>`;
}
function calBirthdays(iso) {
  const ps = bdOn(iso); if (!ps.length) return '';
  return `<div class="h-group"><div class="h-group-title">Birthdays (${ps.length})</div>${ps.map(p => { const a = bdAge(p, iso); return `<div class="hitem"><span class="badge sm" style="background:${bdColor(p.name)}" aria-hidden="true">${esc(p.name.trim()[0] || '?')}</span><span><b>${esc(p.name)}</b>${a > 0 ? ' turns ' + a : ''}${p.note ? ', ' + esc(p.note) : ''}</span></div>`; }).join('')}</div>`;
}
function calRenewals(iso) {
  const ss = S.subs.filter(s => subActive(s) && s.next === iso); if (!ss.length) return '';
  return `<div class="h-group"><div class="h-group-title">Renewals due (${ss.length})</div>${ss.map(s => `<div class="hitem"><span class="badge sm" style="background:${SUB_COLORS[s.cat] || SUB_COLORS.other}" aria-hidden="true">${esc(s.name.trim()[0] || '?')}</span><span><b>${esc(s.name)}</b>, ${esc(money(s.cost, s.cur))} per ${cycleWord(s.cycle)}</span></div>`).join('')}</div>`;
}
