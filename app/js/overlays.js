// overlays.js: Habit drawer and the Data & Settings window.

/* --- OVERLAYS (HABIT DRAWER & SETTINGS MODAL) --- */
/* Keeps what was typed in the habit drawer before it is drawn again. */
function syncDrawer() { const n = $('#hName'), i = $('#hItems'); if (n) HD.name = n.value; if (i) HD.items = i.value; }

function renderOverlays() {
  const ov = $('#overlay'); if (!ov) return;
  if (habitDrawer) {
    const eh = typeof habitDrawer === 'string' ? S.habits.find(x => x.id === habitDrawer) : null;
    const dDays = eh ? (eh.days || []) : NH;
    const afterOpts = [{ v: '', l: 'Nothing' }, ...S.habits.filter(x => !eh || x.id !== eh.id).map(x => ({ v: x.id, l: x.name }))];
    const durOpts = [15, 30, 45, 60, 90, 120].map(n => ({ v: n, l: n + ' min' }));

    ov.innerHTML = `<div class="backdrop" data-act="closeOv">
      <div class="drawer" data-stop="1">
        <div class="row" style="justify-content:space-between">
          <h2>${eh ? 'Edit Habit' : 'New Habit'}</h2>
          <button class="close-btn" data-act="closeOv" aria-label="Close" title="Close (Esc)">×</button>
        </div>
        <input id="hName" placeholder="Habit name" value="${esc(HD.name || '')}">
        <div class="seg" role="tablist" aria-label="Habit type"><button type="button" class="${HD.kind === 'bad' ? '' : 'on'}" data-act="hkind" data-v="good">Good habit</button><button type="button" class="${HD.kind === 'bad' ? 'on' : ''}" data-act="hkind" data-v="bad">Bad habit (avoid)</button></div>
        ${HD.kind === 'bad' ? '<small>The goal is not to do it at all. Every day counts as clean unless you press I Slipped.</small>' : `
        <div>
          <small>Daily checklist (one per line, start with ! to avoid)</small>
          <textarea id="hItems" rows="4" style="margin-top:.375rem" placeholder="Drink water&#10;!No phone first 30m">${esc(HD.items || '')}</textarea>
        </div>
        <div>
          <small>Repeat on (leave empty for every day)</small>
          <div class="picks" style="margin-top:.375rem">${dayChips(dDays, eh ? 'hdays' : 'ndays', eh ? eh.id : '')}</div>
        </div>
        <div style="display:grid;gap:.35rem;font-size:.875rem;color:var(--mu)"><span>Unlocks after</span>${customSelect('hAfter', HD.after, afterOpts)}</div>
        <div class="row" style="align-items:end">
          <div class="grow" style="display:grid;gap:.35rem;font-size:.875rem;color:var(--mu)"><span>Duration</span>${customSelect('hDur', HD.dur, durOpts)}</div>
          <div style="width:9rem;display:grid;gap:.35rem;font-size:.875rem;color:var(--mu)"><span>Reminder</span>${customTime('hRem', HD.rem, { allowClear: true, placeholder: 'None' })}</div>
        </div>
        `}
        <div class="row" style="margin-top:auto;padding-top:1rem">
          <button class="pri grow" data-act="saveHabitDrawer" data-h="${eh ? eh.id : ''}">${eh ? 'Save Changes' : 'Create Habit'}</button>
          ${eh ? `<button class="danger" data-act="delHabit" data-h="${eh.id}">${armed === eh.id ? 'Confirm Delete' : 'Delete'}</button>` : ''}
        </div>
      </div>
    </div>`;
  } else {
    ov.innerHTML = '';
  }
}
