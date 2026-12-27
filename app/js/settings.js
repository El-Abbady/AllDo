// settings.js: the Settings tab: appearance, account, backup and data, keyboard shortcuts.

const THEME_NAMES = { indigo: 'Indigo', blue: 'Cobalt', palladian: 'Palladian' };

function shortcutRows() {
  const mod = navigator.platform.includes('Mac') ? 'Cmd' : 'Ctrl';
  const rows = [
    [mod + ' + K', 'Quick add, search and commands'],
    ...(window.desktop ? [[mod + ' + Shift + Space', 'Quick add from any program (desktop app)']] : []),
    [mod + ' + N', 'New to-do on Today'],
    [mod + ' + B', 'Show or hide the sidebar'],
    ['1 to 7', 'Today, Habits, Calendar, Alarm, Birthdays, Subscriptions, Settings'],
    ['Esc', 'Close a window, menu or the quick add box'],
    ['Right-click a to-do', 'Edit, focus or delete it'],
    ['Up / Down on a timeline handle', 'Move or resize by 15 minutes']
  ];
  return rows.map(([k, d]) => `<div class="kb-row"><kbd>${esc(k)}</kbd><span>${esc(d)}</span></div>`).join('');
}

function vSettings() {
  const cur = themeNow();
  const themes = Object.entries(THEME_NAMES).map(([k, n]) => `<button class="th-opt ${k === cur ? 'on' : ''}" data-act="theme" data-th="${k}" aria-pressed="${k === cur}"><i class="swatch sw-${k}"></i>${n}</button>`).join('');
  return `<header><h1>Settings</h1><small>Appearance, account, backup and shortcuts.</small></header>
  <div class="set-grid">
    <section class="card set-card"><h2>Appearance</h2><small>Your choice is remembered on this device, including on the sign in screen.</small><div class="row" style="flex-wrap:wrap">${themes}</div></section>

    <section class="card set-card"><h2>Reminders</h2><small>Birthday reminders (7 days and 1 day before) and subscription reminders (3 days and 1 day before) are sent from this time each day.</small><div style="width:9rem">${customTime('remAt', S.remindAt || '09:00', { align: 'left' })}</div></section>

    <section class="card set-card"><h2>Account</h2>${cloudOn() && sessionGet() ? accountBlock() : '<small>Online sync is off. Add your project details to js/config.js to use AllDo on more than one device.</small>'}</section>

    <section class="card set-card"><h2>Backup</h2>
      <small>Save everything to one file, or restore from one. Restoring replaces the data on this device; a safety copy of the current data is kept first.</small>
      <div class="row" style="flex-wrap:wrap"><button class="pri" data-act="exportData">Export Backup</button><button data-act="importPick">Import Backup…</button>${window.desktop && window.desktop.openBackups ? '<button data-act="openBackups">Open Backup Folder</button>' : ''}</div>
      <input id="importFile" type="file" accept=".json,application/json" hidden>
      ${window.desktop && window.desktop.backup ? '<small>Automatic backups are saved every day and the last 14 are kept.</small>' : ''}</section>

    <section class="card set-card"><h2>Clear History</h2>
      <small>Removes every finished habit log, completed or scheduled to-do, slip, focus session and daily note. Your habits and open to-dos stay.</small>
      <div><button class="danger" data-act="hdelall">${armed === 'all' ? 'Click Again to Confirm' : 'Clear All History'}</button></div></section>

    <section class="card set-card"><h2>Keyboard Shortcuts</h2><div class="kb">${shortcutRows()}</div></section>

    <section class="card set-card"><h2>Quick Add Examples</h2>
      <small>Type these in the Ctrl+K box (Cmd+K on Mac):</small>
      <div class="kb"><div class="kb-row"><kbd>call Sara tomorrow 6pm</kbd><span>Date and time</span></div><div class="kb-row"><kbd>gym friday 7am for 45m</kbd><span>Weekday and length</span></div><div class="kb-row"><kbd>pay rent dec 20 #Home</kbd><span>Date and list</span></div><div class="kb-row"><kbd>&gt;theme</kbd><span>Only commands</span></div></div></section>
  </div>`;
}
