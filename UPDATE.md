# Updating to AllDo 1.3.0 (final feature build)

New in this version
- **Plan My Day**: on Today, Timeline, press Plan My Day. Habits and to-dos that have no time are placed in free time from now until 22:00, using their lengths (essentials first). Undo is next to it.
- **Now / Next bar** at the top of Today: what is on now, what is next, with Mark Done and Focus buttons.
- **Ctrl+K** (Cmd+K on Mac) opens quick add and search. Type "call Sara tomorrow 6pm for 30m #Work" and press Enter.
  Start with `+` to always add, or `>` to only show commands.
- **Global shortcut** (desktop app): **Ctrl+Shift+Space** (Cmd+Shift+Space on Mac) opens a small add box from anywhere.
- To-dos typed with a time show on the timeline at that time and remind you then.
- Online sync and login (from 1.2.0). Leave `app/js/config.js` empty to stay local only.

Files in this zip
- `app/` (whole folder: delete your old `app` folder first, then copy this one in; keep your edited `config.js` if you already filled it in)
- `main.js` and `preload.js` (replace the old ones, required for the global shortcut)
- `supabase-setup.sql` and `SETUP-CLOUD.md` (for the online database)

Steps
1. Quit AllDo from the tray / menu bar icon.
2. Replace `app`, `main.js` and `preload.js`.
3. In `package.json` set `"version": "1.3.0"`.
4. `npm start` to test. Press Ctrl+Shift+Space from another program to try the quick add window.
5. Build: `npm run dist` (Windows) or `npm run dist:mac` (Mac).

If the global shortcut does nothing, another program is using it. The terminal prints a message; tell me and I will change the keys.

Next step: connect Supabase (SETUP-CLOUD.md, about 10 minutes).
