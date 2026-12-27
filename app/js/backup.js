// backup.js: export and import of all data, plus automatic daily backups in the desktop app.

function backupJson() { return JSON.stringify({ app: 'AllDo', version: 1, exportedAt: new Date().toISOString(), data: S }, null, 2); }

function exportData() {
  const blob = new Blob([backupJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'AllDo-backup-' + TODAY() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup file created');
}

function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result), d = j && j.data ? j.data : j;
      if (!d || !Array.isArray(d.habits) || !Array.isArray(d.todos)) throw new Error('not a backup');
      try { localStorage.setItem(KEY + '-before-import', JSON.stringify(S)); } catch (e) {}   // safety copy
      S = d; normalize(); save();
      habitDrawer = false; showSettings = false; sel = null;
      toast('Backup restored'); render();
    } catch (e) { toast('That file is not an AllDo backup'); }
  };
  r.readAsText(file);
}

/* Desktop app only: the main process writes one file per day and keeps the last 14. */
function autoBackup() { try { if (window.desktop && window.desktop.backup) window.desktop.backup(backupJson(), TODAY()); } catch (e) {} }
autoBackup();
setInterval(autoBackup, 36e5);
