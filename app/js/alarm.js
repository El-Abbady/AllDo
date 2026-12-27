// alarm.js: Alarm tab: alarms, sleep and wake up, ringing screen and sound.

const newAF = () => ({ id: null, fixed: null, time: '07:00', label: '', days: [], snooze: 10 });
let AF = newAF(), R = null, AC = null, beepT = null;
function syncAF() { const l = $('#aLabel'); if (l) AF.label = l.value; }
function nextRing(a) {
  const now = new Date(), [hh, mm] = a.time.split(':').map(Number);
  for (let i = 0; i < 8; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh, mm, 0); if (d > now && (!a.days.length || a.days.includes(d.getDay()))) return d; }
  return null;
}
function until(d) {
  const m = Math.max(1, Math.ceil((d - Date.now()) / 6e4)), dd = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
  return [dd && dd + (dd === 1 ? ' day' : ' days'), h && h + 'h', mi && mi + 'm'].filter(Boolean).join(' ');
}
function rep(a) {
  const s = [...a.days].sort().join('');
  return !a.days.length ? 'Once' : a.days.length === 7 ? 'Every day' : s === '12345' ? 'Weekdays' : s === '06' ? 'Weekends' : `${a.days.length} days/wk`;
}
function nrText(a) {
  if (!a.on) return 'Off';
  if (R && R.id === a.id && R.snoozeAt) return 'Snoozed until ' + new Date(R.snoozeAt).toTimeString().slice(0, 5);
  const d = nextRing(a); return d ? 'Rings in ' + until(d) : '';
}
function earliestAlarmSummary() {
  let bestAl = null, bestDt = null;
  S.alarms.filter(a => a.on).forEach(a => { const d = nextRing(a); if (d && (!bestDt || d < bestDt)) { bestDt = d; bestAl = a; } });
  return bestAl ? `Next alarm: ${bestAl.label || bestAl.time} in ${until(bestDt)}` : 'No active alarms';
}
function sleepStats() {
  const sleep = S.alarms.find(a => a.fixed === 'sleep');
  const wake = S.alarms.find(a => a.fixed === 'wake');
  if (!sleep || !wake) return null;
  const wMin = toMin(wake.time), bMin = toMin(sleep.time);
  const diff = (wMin - bMin + 1440) % 1440;
  return { wake, sleep, hrs: Math.floor(diff / 60), mins: diff % 60 };
}
function alarmCardHtml(a) {
  const pills = ORD.map(d => `<span class="${a.days.includes(d) ? 'on' : ''}">${DN[d][0]}</span>`).join('');
  const isFixed = !!a.fixed;
  const titleLabel = a.fixed === 'sleep' ? 'Sleep' : a.fixed === 'wake' ? 'Wake Up' : (a.label || 'Alarm');
  return `<article class="card acard ${a.on ? '' : 'off'} ${isFixed ? 'fixed' : ''}">
    <div class="row" style="justify-content:space-between">
      <div>
        <div class="atime ${a.on ? '' : 'off'}">${a.time}</div>
        <span class="chip" style="margin-top:.375rem;display:inline-block">${esc(titleLabel)}</span>
      </div>
      <input type="checkbox" class="sw" data-act="atoggle" data-a="${a.id}" role="switch" aria-label="${esc(titleLabel)} on" ${a.on ? 'checked' : ''}>
    </div>
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem">
      <div class="day-pills">${pills}</div>
      <small style="white-space:nowrap">${rep(a)}</small>
    </div>
    <div class="row" style="justify-content:space-between;border-top:1px solid var(--hl);padding-top:.625rem">
      <small data-nr="${a.id}">${esc(nrText(a))}</small>
      <div class="row" style="gap:.25rem">
        <button class="x" data-act="aedit" data-a="${a.id}" aria-label="Edit ${esc(titleLabel)}">\u270e</button>
        ${isFixed ? '' : `<button class="x" data-act="adel" data-a="${a.id}" aria-label="Delete alarm">\u00d7</button>`}
      </div>
    </div>
  </article>`;
}
function vAlarm() {
  const nowStr = new Date().toTimeString().slice(0, 5), dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const sleepAl = S.alarms.find(a => a.fixed === 'sleep');
  const wakeAl = S.alarms.find(a => a.fixed === 'wake');
  const fixedAlarms = [sleepAl, wakeAl].filter(Boolean);
  const otherAlarms = S.alarms.filter(a => !a.fixed);

  const days = ORD.map(d => `<button class="dchip ${AF.days.includes(d) ? 'on' : ''}" data-act="aday" data-d="${d}" aria-pressed="${AF.days.includes(d)}">${DN[d]}</button>`).join('');
  const snzOpts = [{ v: 0, l: 'Off' }, { v: 5, l: '5 minutes' }, { v: 10, l: '10 minutes' }, { v: 30, l: '30 minutes' }];
  const slp = sleepStats();
  const habitOpts = [{ v: '', l: 'None' }, ...S.habits.map(h => ({ v: h.id, l: h.name }))];
  const formTitle = AF.fixed === 'sleep' ? 'Edit Sleep' : AF.fixed === 'wake' ? 'Edit Wake Up' : AF.id ? 'Edit Alarm' : 'New Alarm';

  return `<header><h1>Alarm</h1><small>Alarms ring while AllDo is running, even when its window is closed.</small></header>
  <div class="card clock-hero">
    <div>
      <div class="live-clock" id="liveClock">${nowStr}</div>
      <small id="liveDate">${dateStr}</small>
    </div>
    <div class="next-pill">${ALARM_SVG}<span id="nextAlarmBanner">${esc(earliestAlarmSummary())}</span></div>
  </div>

  <div class="alarm-layout">
    <div style="display:grid;gap:1.5rem">
      <section>
        <div class="sec-hdr"><div class="row" style="gap:.25rem"><button class="chev" data-act="coll" data-id="sec:sleep" aria-expanded="${!S.collapsed['sec:sleep']}" aria-label="${S.collapsed['sec:sleep'] ? 'Expand' : 'Collapse'} Sleep and Wake Up"></button><h2>Sleep | Wake Up</h2></div><small>${S.collapsed['sec:sleep'] && slp ? `Sleep ${slp.sleep.time}, wake ${slp.wake.time}, ${slp.hrs}h ${String(slp.mins).padStart(2, '0')}m` : 'Fixed daily schedule'}</small></div>
        ${S.collapsed['sec:sleep'] ? '' : `<div class="alarm-grid">${fixedAlarms.map(alarmCardHtml).join('')}</div>`}
      </section>

      <section>
        <div class="sec-hdr"><div class="row" style="gap:.25rem"><button class="chev" data-act="coll" data-id="sec:other" aria-expanded="${!S.collapsed['sec:other']}" aria-label="${S.collapsed['sec:other'] ? 'Expand' : 'Collapse'} other alarms"></button><h2>Other</h2></div><small>${otherAlarms.length} ${otherAlarms.length === 1 ? 'alarm' : 'alarms'}</small></div>
        ${S.collapsed['sec:other'] ? '' : `<div class="alarm-grid">${otherAlarms.map(alarmCardHtml).join('') || '<p class="empty">No other alarms yet. Create one using the form on the right.</p>'}</div>`}
      </section>
    </div>

    <aside style="display:grid;gap:1.25rem">
      <div class="form" id="alarmFormCard">
        <h2>${formTitle}</h2>
        ${customTime('aTime', AF.time, { align: 'left' })}
        ${AF.fixed ? `<input id="aLabel" value="${esc(AF.fixed === 'sleep' ? 'Sleep' : 'Wake Up')}" disabled style="opacity:.75">` : `<input id="aLabel" placeholder="Label (e.g. Gym, Medicine)" value="${esc(AF.label)}">`}
        <div><small>Repeat. Leave empty to ring once.</small><div class="picks" style="margin-top:6px">${days}</div></div>
        <div class="row"><span class="grow" style="font-size:.875rem">Snooze</span><div style="width:9.5rem">${customSelect('aSnz', +AF.snooze || 0, snzOpts)}</div></div>
        <div class="row"><button class="pri grow" data-act="asave">Save Alarm</button>${AF.id ? '<button data-act="acancel">Cancel</button>' : ''}</div>
      </div>

      <div class="card" style="padding:1.125rem;display:grid;gap:.75rem">
        <h2>Alarm Sound</h2>
        <div style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)"><span>Sound</span>${customSelect('aSound', S.alarmSound || 'beep', SOUND_OPTS)}</div>
        <div style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)"><label for="aVol">Volume <b id="aVolVal" style="color:var(--tx)">${S.alarmVol === undefined ? 70 : S.alarmVol}%</b></label><input id="aVol" type="range" min="0" max="100" step="5" value="${S.alarmVol === undefined ? 70 : S.alarmVol}"></div>
        <button data-act="aTest">Play Sound</button>
      </div>

      <div class="card" style="padding:1.125rem;display:grid;gap:.75rem">
        <h2>Sleep | Wake Up Window</h2>
        ${slp ? `<div class="lb-stat"><span class="muted">Duration (${slp.sleep.time} → ${slp.wake.time})</span><b>${slp.hrs}h ${String(slp.mins).padStart(2, '0')}m</b></div>` : ''}
        <div style="display:grid;gap:.35rem;font-size:.8125rem;color:var(--mu)">
          <span>Prompt habit on Wake Up dismiss</span>
          ${customSelect('sleepLink', S.sleepLink, habitOpts)}
        </div>
      </div>
    </aside>
  </div>`;
}
function initAudio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function beep() {
  try { initAudio(); if (AC) playAlarmSound(); } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) {}
}
function showRing(a) {
  R = { id: a.id, snoozeAt: 0 }; const el = $('#ring');
  el.innerHTML = `<div class="big">${a.time}</div><h2>${esc(a.label || 'Alarm')}</h2><div class="row" style="justify-content:center">${a.snooze ? `<button data-act="rsnooze">Snooze ${a.snooze} min</button>` : ''}<button class="pri" data-act="rstop">Stop</button></div>`;
  try { window.desktop && window.desktop.ring(a.label || 'Alarm', 'Alarm at ' + a.time); } catch (e) {}
  el.style.display = 'flex'; clearInterval(beepT); beepT = setInterval(beep, 1500); beep();
}
function hideRing() { clearInterval(beepT); $('#ring').style.display = 'none'; }
setInterval(() => {
  const n = new Date(), hm = n.toTimeString().slice(0, 5), key = TODAY() + hm;
  S.alarms.forEach(a => { if (a.on && a.time === hm && a.last !== key && (!a.days.length || a.days.includes(n.getDay()))) { a.last = key; save(); showRing(a); } });
  if (R && R.snoozeAt && Date.now() >= R.snoozeAt) { const a = S.alarms.find(x => x.id === R.id); R.snoozeAt = 0; if (a) showRing(a); }
  const tc = $('#todayClock'); if (tc) tc.textContent = hm;
  if (view === 'alarm') {
    const lc = $('#liveClock'); if (lc) lc.textContent = hm;
    const ld = $('#liveDate'); if (ld) ld.textContent = n.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const nb = $('#nextAlarmBanner'); if (nb) nb.textContent = earliestAlarmSummary();
    document.querySelectorAll('[data-nr]').forEach(el => { const a = S.alarms.find(x => x.id === el.dataset.nr); el.textContent = a ? nrText(a) : ''; });
  }
}, 1000);

/* Volume slider: saved as you move it, and a sample plays when you let go. */
document.addEventListener('input', e => { if (e.target.id !== 'aVol') return; S.alarmVol = +e.target.value; const v = $('#aVolVal'); if (v) v.textContent = S.alarmVol + '%'; save(); });
document.addEventListener('change', e => { if (e.target.id === 'aVol') { initAudio(); playAlarmSound(); } });
