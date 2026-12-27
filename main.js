const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeTheme, nativeImage, shell, globalShortcut, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const isMac = process.platform === 'darwin';

// The app was first called "Daily". Keep using that data folder so the rename to AllDo does not hide saved data.
app.setPath('userData', path.join(app.getPath('appData'), 'Daily'));

app.setAppUserModelId('com.daily.planner');                       // Windows notifications
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // alarm sound without a click

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win, tray, quitting = false;

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 360, minHeight: 560,
    autoHideMenuBar: true, show: false,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',   // macOS: traffic lights sit inside the sidebar
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#030712' : '#f9fafb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,   // keep timers exact while the window is hidden
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  // Closing the window hides it so alarms keep working. Quit from the tray / menu bar icon, or Cmd+Q.
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
}

/* ---- Quick add: a small window opened from anywhere with a global shortcut ---- */
const QUICK_KEY = 'CommandOrControl+Shift+Space';
let quickWin = null;
function createQuick() {
  quickWin = new BrowserWindow({
    width: 620, height: 136, show: false, frame: false, resizable: false, alwaysOnTop: true, skipTaskbar: true, fullscreenable: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#171026' : '#EEE9DF',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  quickWin.loadFile(path.join(__dirname, 'app', 'quick.html'));
  quickWin.on('blur', () => { if (quickWin && quickWin.isVisible()) quickWin.hide(); });
  quickWin.on('closed', () => { quickWin = null; });
}
function showQuick() {
  if (!quickWin) createQuick();
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea, w = quickWin.getSize()[0];
  quickWin.setPosition(Math.round(area.x + (area.width - w) / 2), Math.round(area.y + area.height * 0.22));
  quickWin.show(); quickWin.focus(); quickWin.webContents.send('quick-reset');
}
ipcMain.on('quick:submit', (_e, text) => { if (quickWin) quickWin.hide(); if (win) win.webContents.send('quick-add', String(text)); });
ipcMain.on('quick:close', () => { if (quickWin) quickWin.hide(); });

function showWin() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}

app.on('second-instance', showWin);
app.on('activate', showWin);                 // click on the Dock icon
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());

app.whenReady().then(() => {
  createWindow();
  createQuick();
  if (!globalShortcut.register(QUICK_KEY, showQuick)) console.log('Quick add shortcut is already used by another app: ' + QUICK_KEY);
  const icon = isMac
    ? path.join(__dirname, 'build', 'trayTemplate.png')   // black template image, macOS tints it for light/dark menu bar
    : nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')).resize({ width: 32, height: 32 });
  tray = new Tray(icon);
  tray.setToolTip('AllDo');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open AllDo', click: showWin },
    { label: isMac ? 'Open at Login' : 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked, args: ['--hidden'] }) },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', showWin);
});

ipcMain.on('ring', (_e, title, body) => {
  showWin();
  if (isMac && app.dock) app.dock.bounce('critical'); else if (win) win.flashFrame(true);
  new Notification({ title: String(title), body: String(body) }).show();
});
ipcMain.on('notify', (_e, title, body) => new Notification({ title: String(title), body: String(body) }).show());

// Daily backups: one file per day in the data folder, last 14 kept.
const backupDir = () => path.join(app.getPath('userData'), 'backups');
ipcMain.handle('backup:write', (_e, json, day) => {
  try {
    const dir = backupDir(); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'AllDo-' + String(day).replace(/[^0-9-]/g, '') + '.json'), String(json));
    fs.readdirSync(dir).filter(f => /^AllDo-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().slice(14).forEach(f => fs.unlinkSync(path.join(dir, f)));
    return true;
  } catch (e) { return false; }
});
ipcMain.handle('backup:open', () => { fs.mkdirSync(backupDir(), { recursive: true }); return shell.openPath(backupDir()); });
