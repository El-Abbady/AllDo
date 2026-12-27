const { contextBridge, ipcRenderer } = require('electron');

// The page calls these when an alarm rings or a reminder fires.
contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  ring: (title, body) => ipcRenderer.send('ring', title, body),
  notify: (title, body) => ipcRenderer.send('notify', title, body),
  backup: (json, day) => ipcRenderer.invoke('backup:write', json, day),
  openBackups: () => ipcRenderer.invoke('backup:open'),
  // quick add window (global shortcut)
  quickSubmit: text => ipcRenderer.send('quick:submit', text),
  quickClose: () => ipcRenderer.send('quick:close'),
  onQuickAdd: cb => ipcRenderer.on('quick-add', (_e, text) => cb(text)),
  onQuickReset: cb => ipcRenderer.on('quick-reset', () => cb())
});
