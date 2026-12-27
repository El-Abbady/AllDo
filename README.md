# AllDo for Windows

A Windows app version of the AllDo planner (to-dos, habits, focus timer, timeline, alarms).
It runs the same page inside Electron and adds things a browser tab cannot do:

- Alarms and habit reminders keep working with the window closed (the app stays in the system tray).
- Real Windows notifications, taskbar flash, and the alarm sound plays without a click.
- Optional "Start with Windows" (right-click the tray icon).

## Build it (about 5 minutes)

1. Install Node.js LTS from https://nodejs.org
2. Unzip this folder. Open PowerShell in it (Shift + right-click, "Open in Terminal").
3. Run: `npm install --save-dev electron electron-builder`
4. Test it: `npm start`
5. Make the installer: `npm run dist`
   The installer appears in `dist\` (for example `AllDo Setup 1.1.0.exe`). Double-click it to install.

## Notes

- Closing the window hides it to the tray. Use the tray menu, Quit, to exit fully.
- Data is saved on this PC (app data folder). It is separate from the browser version, so data from the web page does not carry over.
- Windows may show a SmartScreen warning because the installer is not code-signed. Choose "More info", then "Run anyway".
- Windows Focus Assist or Do Not Disturb can hide notifications. The alarm screen and sound still appear.
- App icon: replace `build\icon.png` (512 x 512) before step 5 to change it.
- The app page is `app\index.html`. Edit it to change the design.
