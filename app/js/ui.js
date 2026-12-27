// ui.js: Reusable interface pieces: custom dropdown, time picker, day chips, collapse button.

function customSelect(id, val, opts, disabled = false) {
  const cur = opts.find(o => String(o.v) === String(val)) || opts[0] || { v: '', l: '' };
  return `<div class="dd" data-dd="${id}">
    <button type="button" class="dd-btn" data-act="ddTog" data-dd="${id}" ${disabled ? 'disabled' : ''}>
      <span class="dd-lbl">${esc(cur.l)}</span>
      <svg class="dd-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    <div class="dd-menu" role="listbox">
      ${opts.map(o => `<button type="button" class="dd-opt ${String(o.v) === String(val) ? 'on' : ''}" data-act="ddPick" data-dd="${id}" data-v="${esc(o.v)}"><span>${esc(o.l)}</span>${String(o.v) === String(val) ? '<span>✓</span>' : ''}</button>`).join('')}
    </div>
  </div>`;
}
function customTime(id, val, opts = {}) {
  const [hh, mm] = (val && val.includes(':')) ? val.split(':') : ['09', '00'];
  const hours = [...Array(24)].map((_, i) => String(i).padStart(2, '0'));
  const mins = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
  if (val && val.includes(':') && !mins.includes(mm)) mins.push(mm), mins.sort();
  const display = val || (opts.placeholder || 'None');
  return `<div class="tp ${opts.align === 'left' ? 'tp-left' : ''}" data-tp="${id}">
    <button type="button" class="tp-btn" data-act="tpTog" data-tp="${id}">
      <span>${esc(display)}</span>
      <span style="color:var(--mu);display:inline-flex">${CLOCK_SVG}</span>
    </button>
    <div class="tp-pop" role="dialog" aria-label="Choose time">
      <div class="tp-cols">
        <div>
          <div class="tp-col-lbl">Hour</div>
          <div class="tp-list">${hours.map(h => `<button type="button" class="tp-cell ${val && h === hh ? 'on' : ''}" data-act="tpH" data-tp="${id}" data-h="${h}">${h}</button>`).join('')}</div>
        </div>
        <div>
          <div class="tp-col-lbl">Minute</div>
          <div class="tp-list">${mins.map(m => `<button type="button" class="tp-cell ${val && m === mm ? 'on' : ''}" data-act="tpM" data-tp="${id}" data-m="${m}">${m}</button>`).join('')}</div>
        </div>
      </div>
      <div class="tp-presets">
        ${['07:00', '09:00', '13:00', '18:00', '21:00'].map(p => `<button type="button" class="tp-pre" data-act="tpPre" data-tp="${id}" data-v="${p}">${p}</button>`).join('')}
        ${opts.allowClear ? `<button type="button" class="tp-pre" data-act="tpClear" data-tp="${id}" style="color:var(--rd)">Clear</button>` : ''}
      </div>
    </div>
  </div>`;
}
function collBtn(keys) {
  if (!keys.length) return '';
  const all = keys.every(k => S.collapsed[k]);
  return `<button class="icon-btn" data-act="collall" data-k="${keys.join(',')}" data-v="${all ? 0 : 1}" title="${all ? 'Expand All' : 'Collapse All'}" aria-label="${all ? 'Expand All' : 'Collapse All'}">${all ? '⊞' : '⊟'}</button>`;
}
function getTimeVal(tpId) {
  if (tpId === 'remAt') return S.remindAt || '09:00';
  if (tpId === 'aTime') return AF.time || '07:00';
  if (tpId === 'hRem') return HD.rem || '';
  if (tpId.startsWith('rem:')) return calRem[tpId.slice(4)] || '09:00';
  return '09:00';
}
function setTimeVal(tpId, newVal, keepOpen = false) {
  if (tpId === 'remAt' && newVal) { S.remindAt = newVal; save(); }
  const oldLists = document.querySelectorAll(`.tp[data-tp="${tpId}"] .tp-list`);
  const savedScroll = [...oldLists].map(l => l.scrollTop);

  if (tpId === 'aTime') { syncAF(); AF.time = newVal; render(); }
  else if (tpId === 'hRem') { syncDrawer(); HD.rem = newVal; renderOverlays(); }
  else if (tpId.startsWith('rem:')) { calRem[tpId.slice(4)] = newVal; render(); }

  const el = document.querySelector(`.tp[data-tp="${tpId}"]`);
  if (el) {
    if (keepOpen) el.classList.add('open');
    const newLists = el.querySelectorAll('.tp-list');
    newLists.forEach((l, idx) => {
      if (savedScroll[idx] !== undefined) l.scrollTop = savedScroll[idx];
      const active = l.querySelector('.tp-cell.on');
      if (active) active.scrollIntoView({ block: 'nearest' });
    });
  }
}
const dayChips = (days, act, hid) => ORD.map(d => `<button class="dchip ${days.includes(d) ? 'on' : ''}" data-act="${act}" data-d="${d}" ${hid ? `data-h="${hid}"` : ''} aria-pressed="${days.includes(d)}">${DN[d]}</button>`).join('');
