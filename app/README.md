# AllDo app folder

No build step. `index.html` loads the CSS and JavaScript files below, in this order.
JavaScript files are plain scripts that share one scope, so a file can use anything defined in a file listed above it,
and functions in any file can call each other once the page has loaded.

## JavaScript (`js/`)
| File | What is in it |
| --- | --- |
| `utils.js` | Date helpers, text escaping, icons, the toast message |
| `state.js` | Saved data (localStorage), starter data, `normalize()`, screen state variables |
| `habit-logic.js` | Done checks, streaks, slips, history info, wipe |
| `ui.js` | Custom dropdown, time picker, day chips, collapse button |
| `focus.js` | Focus timer, dial and the sidebar mini player |
| `today.js` | Today tab |
| `habits.js` | Habits tab: heatmap, charts, cards |
| `calendar.js` | Calendar tab |
| `alarm.js` | Alarm tab, ringing screen, sound |
| `overlays.js` | Habit drawer and the Data & Settings window |
| `events.js` | Clicks, keyboard, right-click menu, drag scrolling |
| `timeline.js` | Day timeline: drag, resize, swipe |
| `backup.js` | Export, import and daily automatic backups |
| `quickparse.js` | Turns "call Sara tomorrow 6pm #Work" into a to-do with date, time, length and list (also used by `quick.html`) |
| `plan.js` | Plan My Day and the Now / Next bar |
| `quick.js` | Adds a to-do from one typed sentence (Ctrl+K and the global shortcut) |
| `palette.js` | Ctrl+K palette: quick add, search and commands |
| `merge.js` | Three-way merge for cloud sync (pure functions) |
| `config.js`, `session.js`, `cloud.js`, `auth-ui.js` | Online sync and the sign in screen. `config.js` holds your database URL and key |
| `main.js` | `render()`, reminders and start up. Always loads last |

## CSS (`css/`)
`themes` (three palettes), `base`, `controls`, `sidebar`, `overlays`, `cards`, `today`, `focus`, `timeline`,
`habits`, `calendar`, `alarm`, `responsive`, `plan`, `palette`, `auth`, and `quick` (only for the shortcut window). Order matters: later files can override earlier ones.

## Adding a feature
1. Create `js/my-feature.js` (and `css/my-feature.css` if it needs styles).
2. Add its `<script>` / `<link>` tag in `index.html` before `js/main.js`.
3. Add click handling in `events.js` (a new `else if (a === 'myAction')` branch) and draw it from the right `v...()` view function.

## Data shape
Everything lives in one object, `S`, saved as JSON under the key in `state.js`.
Habits, to-dos, lists, alarms, focus logs, notes, plan, theme and collapsed states are all inside it.

## Other pages
`quick.html` is the small window opened by the global shortcut (Ctrl+Shift+Space, or Cmd+Shift+Space on Mac). It only types and previews; the main window saves the to-do.
