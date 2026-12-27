// pin.js: 4-digit PIN lock (SHA-256 hash in localStorage), Ctrl+L quick lock, auto-lock on tab hide.

const PIN_HASH_KEY = 'alldo-pin-hash';
const PIN_HIDE_KEY = 'alldo-pin-autohide';

const PIN = {
  open: false,
  mode: 'unlock', // 'unlock' | 'set' | 'confirm' | 'verify-disable' | 'verify-change'
  digits: '',
  first: '',
  err: '',
  shake: false
};

function hasPin() {
  try { return !!localStorage.getItem(PIN_HASH_KEY); } catch (e) { return false; }
}
function pinAutoHide() {
  try {
    const v = localStorage.getItem(PIN_HIDE_KEY);
    return v === null ? true : v === '1';
  } catch (e) { return true; }
}
function setPinAutoHide(on) {
  try { localStorage.setItem(PIN_HIDE_KEY, on ? '1' : '0'); } catch (e) {}
}

async function hashPin(code) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('alldo-pin:' + code));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback if crypto.subtle unavailable
  let h = 0x811c9dc5;
  const s = 'alldo-pin:' + code;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return 'fb-' + (h >>> 0).toString(16);
}

function pinTitle() {
  if (PIN.mode === 'set') return ['Set 4-Digit PIN', 'Choose a 4-digit PIN to lock AllDo.'];
  if (PIN.mode === 'confirm') return ['Confirm PIN', 'Enter the same 4 digits again.'];
  if (PIN.mode === 'verify-disable') return ['Disable PIN Lock', 'Enter your current PIN to turn off lock.'];
  if (PIN.mode === 'verify-change') return ['Current PIN', 'Enter your current PIN to change it.'];
  return ['AllDo is Locked', 'Enter your 4-digit PIN to unlock.'];
}

function renderPin() {
  const el = document.getElementById('pinLock');
  if (!el) return;
  if (!PIN.open) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const [title, sub] = pinTitle();
  const dots = [0, 1, 2, 3].map(i => `<span class="pin-dot${i < PIN.digits.length ? ' on' : ''}"></span>`).join('');
  const keys = ['1','2','3','4','5','6','7','8','9','','0','del'].map(k => {
    if (k === '') return '<span class="pin-key empty"></span>';
    if (k === 'del') return '<button type="button" class="pin-key fn" data-pin="del" aria-label="Backspace">⌫</button>';
    return `<button type="button" class="pin-key" data-pin="${k}">${k}</button>`;
  }).join('');
  const canCancel = PIN.mode !== 'unlock';
  el.innerHTML = `<div class="pin-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="pin-head"><h2>${esc(title)}</h2><small>${esc(sub)}</small></div>
    <div class="pin-dots${PIN.shake ? ' shake' : ''}">${dots}</div>
    <div class="pin-err" role="alert">${esc(PIN.err)}</div>
    <div class="pin-pad">${keys}</div>
    ${canCancel ? '<button type="button" class="pin-cancel" data-pin="cancel">Cancel</button>' : ''}
  </div>`;
  PIN.shake = false;
}

function openPin(mode) {
  PIN.open = true;
  PIN.mode = mode;
  PIN.digits = '';
  PIN.err = '';
  if (mode !== 'confirm') PIN.first = '';
  renderPin();
}

function lockNow() {
  if (!hasPin()) {
    toast('Set a 4-digit PIN in Settings → Security & Sync first.');
    return;
  }
  openPin('unlock');
}

function pinWrong(msg) {
  PIN.err = msg || 'Incorrect PIN. Try again.';
  PIN.digits = '';
  PIN.shake = true;
  renderPin();
}

async function pinSubmit() {
  const code = PIN.digits;
  if (PIN.mode === 'set') {
    PIN.first = code;
    openPin('confirm');
    return;
  }
  if (PIN.mode === 'confirm') {
    if (code !== PIN.first) {
      pinWrong('PINs did not match. Start over.');
      PIN.mode = 'set';
      PIN.first = '';
      setTimeout(renderPin, 350);
      return;
    }
    const h = await hashPin(code);
    try { localStorage.setItem(PIN_HASH_KEY, h); } catch (e) {}
    PIN.open = false;
    PIN.digits = '';
    PIN.first = '';
    renderPin();
    toast('4-digit PIN saved.');
    if (view === 'settings') render();
    return;
  }
  const stored = localStorage.getItem(PIN_HASH_KEY);
  const h = await hashPin(code);
  if (h !== stored) {
    pinWrong('Incorrect PIN.');
    return;
  }
  if (PIN.mode === 'unlock') {
    PIN.open = false;
    PIN.digits = '';
    renderPin();
    return;
  }
  if (PIN.mode === 'verify-disable') {
    try { localStorage.removeItem(PIN_HASH_KEY); } catch (e) {}
    PIN.open = false;
    PIN.digits = '';
    renderPin();
    toast('PIN lock turned off.');
    if (view === 'settings') render();
    return;
  }
  if (PIN.mode === 'verify-change') {
    openPin('set');
  }
}

function pinKeyInput(k) {
  if (!PIN.open) return;
  if (k === 'del') {
    PIN.digits = PIN.digits.slice(0, -1);
    PIN.err = '';
    renderPin();
    return;
  }
  if (k === 'cancel' && PIN.mode !== 'unlock') {
    PIN.open = false;
    PIN.digits = '';
    PIN.first = '';
    renderPin();
    return;
  }
  if (/^[0-9]$/.test(k) && PIN.digits.length < 4) {
    PIN.digits += k;
    PIN.err = '';
    renderPin();
    if (PIN.digits.length === 4) setTimeout(pinSubmit, 90);
  }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-pin]');
  if (!b) return;
  pinKeyInput(b.dataset.pin);
});

document.addEventListener('keydown', e => {
  if (PIN.open) {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); pinKeyInput(e.key); return; }
    if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); pinKeyInput('del'); return; }
    if (e.key === 'Escape' && PIN.mode !== 'unlock') { e.preventDefault(); e.stopPropagation(); pinKeyInput('cancel'); return; }
    e.stopPropagation();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
    e.preventDefault();
    lockNow();
  }
}, true);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && hasPin() && pinAutoHide() && !PIN.open) {
    openPin('unlock');
  }
});

// Auto-lock immediately on app open if a PIN is configured
if (hasPin()) {
  openPin('unlock');
}
