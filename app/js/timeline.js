// timeline.js: Day timeline: blocks, drag to move and resize, swipe actions.

const swipeActs = i => `<div class="sa"><button data-act="tlclear" data-id="${i.id}">Unschedule</button><button class="danger" data-act="tldel" data-id="${i.id}">Delete</button></div>`;
document.addEventListener('pointerdown', e => {
  const i = e.target.closest('.tbi'); if (!i || e.target.closest('button,[data-grip],[data-rs]') || !i.parentElement.querySelector('.sa')) return;
  sw = { i, x: e.clientX, y: e.clientY, base: i.classList.contains('open') ? -144 : 0, dx: 0, lock: false, id: i.parentElement.dataset.id };
});
document.addEventListener('pointermove', e => {
  if (!sw || drag) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.lock) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 8) return; sw.lock = true; }
  sw.dx = Math.max(-144, Math.min(96, sw.base + dx));
  sw.i.style.transition = 'none'; sw.i.style.transform = `translateX(${sw.dx}px)`;
});
document.addEventListener('pointerup', () => {
  if (!sw) return; const s = sw; sw = null; if (!s.lock) return;
  s.i.style.transition = ''; s.i.style.transform = '';
  if (s.dx > 80) { const x = S.todos.find(z => z.id === s.id); if (x) { x.done = !x.done; x.doneAt = x.done ? TODAY() : null; save(); } render(); }
  else s.i.classList.toggle('open', s.dx < -60);
});
document.addEventListener('pointercancel', () => { if (sw) { sw.i.style.transition = ''; sw.i.style.transform = ''; sw = null; } });
const TL0 = 360, TL1 = 1440, PXM = 1.6;
function planAt(id, k, h) {
  const p = (S.plan[k] || {})[id]; if (p === -1) return null; if (p !== undefined) return p;
  const x = S.todos.find(z => z.id === id); if (x && x.timeAt && x.dueDate === k) return toMin(x.timeAt);   // a to-do typed with a time
  return h && h.rem ? toMin(h.rem) : null;
}
function vTimeline() {
  const t = TODAY(), all = planItems();
  const placed = all.filter(i => i.at !== null).map(i => ({ ...i, at: Math.min(TL1 - i.dur, Math.max(TL0, i.at)) })).sort((a, b) => a.at - b.at);
  const tray = all.filter(i => i.at === null), ends = [];
  placed.forEach(i => { let l = ends.findIndex(e => i.at >= e); if (l < 0) l = ends.length; ends[l] = i.at + Math.max(i.dur, 28); i.lane = l; });
  const L = Math.max(1, ends.length), hours = [];
  for (let m = TL0; m < TL1; m += 60) hours.push(`<div class="hr" style="top:${(m - TL0) * PXM}px"><span>${hhmm(m)}</span></div>`);
  const n = new Date(), nm = n.getHours() * 60 + n.getMinutes();
  const line = nm >= TL0 ? `<div class="nowl" style="top:${(nm - TL0) * PXM}px"></div>` : '';
  const blocks = placed.map(i => `<div class="tb ${i.done ? 'done' : ''}" data-id="${i.id}" style="top:${(i.at - TL0) * PXM}px;height:${Math.max(44, i.dur * PXM)}px;left:calc(56px + ${i.lane} * (100% - 56px) / ${L});width:calc((100% - 56px) / ${L} - 6px)">${i.kind === 't' ? swipeActs(i) : ''}<div class="tbi"><button class="tk ${i.done ? 'on' : ''}" data-act="${i.kind === 'h' ? 'tlh' : 'todo'}" data-h="${i.id}" data-t="${i.id}" aria-pressed="${i.done}" aria-label="Mark ${esc(i.name)} done"></button><div class="grow"><b>${esc(i.name)}</b><small data-lbl>${rng(i.at, i.dur)}</small></div><button class="x" data-act="tlclear" data-id="${i.id}" aria-label="Remove ${esc(i.name)} from timeline">×</button><span class="grip" data-grip tabindex="0" role="button" aria-label="Move ${esc(i.name)}. Drag, or use the up and down arrow keys."></span><span class="rs" data-rs tabindex="0" role="button" aria-label="Change the length of ${esc(i.name)}. Drag, or use the up and down arrow keys."></span></div></div>`).join('');
  return `<div class="row tl-bar"><h2>Timeline</h2><div class="row"><button class="pri" data-act="planDay">Plan My Day</button>${planBackup ? '<button data-act="planUndo">Undo</button>' : ''}${planRedo ? '<button data-act="planRedo">Redo</button>' : ''}</div></div><small>Drag handles to move or resize scheduled blocks.</small>${tray.length ? `<div class="picks tray" style="margin-top:.5rem">${tray.map(i => `<button data-act="tladd" data-id="${i.id}">+ ${esc(i.name)}</button>`).join('')}</div>` : ''}<div class="tl" style="height:${(TL1 - TL0) * PXM}px">${hours.join('')}${line}${blocks}</div>`;
}
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-grip],[data-rs]'); if (!g) return;
  const b = g.closest('.tb'); drag = { b, id: b.dataset.id, rs: g.hasAttribute('data-rs'), y: e.clientY, top: parseFloat(b.style.top), dur: itemOf(b.dataset.id).dur || 30 };
  b.classList.add('drag'); g.setPointerCapture(e.pointerId); e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.rs) { const d = Math.min(240, Math.max(15, Math.round((drag.dur + (e.clientY - drag.y) / PXM) / 15) * 15)); drag.nd = d; drag.b.style.height = Math.max(44, d * PXM) + 'px'; drag.b.querySelector('[data-lbl]').textContent = rng(TL0 + Math.round(parseFloat(drag.b.style.top) / PXM), d); return; }
  const top = Math.min((TL1 - drag.dur - TL0) * PXM, Math.max(0, drag.top + e.clientY - drag.y)), m = TL0 + Math.round(top / PXM / 15) * 15;
  drag.m = m; drag.b.style.top = (m - TL0) * PXM + 'px'; drag.b.querySelector('[data-lbl]').textContent = rng(m, drag.dur);
});
const endDrag = () => { if (!drag) return; const d = drag; drag = null; if (d.nd !== undefined) { itemOf(d.id).dur = d.nd; save(); } if (d.m !== undefined) { (S.plan[TODAY()] = S.plan[TODAY()] || {})[d.id] = d.m; save(); } render(); };
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', e => {
  const g = e.target.closest && e.target.closest('[data-grip],[data-rs]'); if (!g || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  const b = g.closest('.tb'), k = TODAY(), p = S.plan[k] = S.plan[k] || {}, cur = TL0 + Math.round(parseFloat(b.style.top) / PXM), it = itemOf(b.dataset.id), rs = g.hasAttribute('data-rs'), s = e.key === 'ArrowUp' ? -15 : 15;
  if (rs) it.dur = Math.min(240, Math.max(15, (it.dur || 30) + s)); else p[b.dataset.id] = Math.min(TL1 - (it.dur || 30), Math.max(TL0, cur + s)); e.preventDefault(); save(); render();
  const nb = document.querySelector(`.tb[data-id="${b.dataset.id}"] [${rs ? 'data-rs' : 'data-grip'}]`); if (nb) nb.focus();
});
