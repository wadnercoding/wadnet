# Wadnet

A personal assistant web app for your phone: search, notes, reminders and AI answers from your own data.

This repository holds only the app's code. It contains no personal data. You load your own data file on your phone, where it stays in the app's local storage. To start, answer the short setup questions on the first screen, or load a data file (Settings → Your data, where you can also download a template). Either can be edited or removed later; a data file can be disconnected without touching the file. AI requests go from the phone straight to the provider you choose, with your own key. There is no server.

## Notes and reminders

Notes are full-width rows grouped like iPhone Notes: Pinned, Today, Yesterday, Previous 7 Days, Previous 30 Days, then months and years. Swipe a row right to pin it, or left to show Delete (with Undo). Tap it to open the note full screen, and tap the back arrow to save and go back. Ask sits on each row and inside the note.

Reminders show as a list or a month calendar, with a search bar. Tap a reminder to edit it, give it a priority (Low !, Medium !!, High !!!) or a colored flag, and filter by Flagged or High priority. Tap a day to see and add that day's reminders. Settings → Reminders sets which view opens first (Calendar unless you change it). Every reminder has Ask.

## Settings

Settings are grouped: General (Appearance: System, Light or Dark; Language), AI, Your data, Tasks & reminders, Privacy & security, Coming soon and About. Each section opens and closes, and the search box at the top finds any setting. "Coming soon" holds the next features: MCP servers, custom tools (webhooks and REST), your own database and memory, presets with structured output, and outbound webhooks.

Light mode is a white page with black type, orange actions, gray fills and pill buttons. Its shape rules sit under `[data-mode=light]` in `index.html`, so they never touch dark mode.

## Tasks

The Tasks tab keeps tasks and sub-tasks in your own order, with an optional due date and a project. Tasks come from four places:

- **You:** tap +, or add sub-tasks inside a task.
- **An AI answer:** tap Task under the answer. A numbered or bulleted list in the answer can become the sub-tasks.
- **The AI itself:** ask for a plan or a to-do list. The AI proposes tasks and you add them with one tap. It can also propose marking a task done.
- **A file:** Import takes a `.json` task list or a `.md` checklist (`- [ ] Task`, indent for sub-tasks, `## Project` headings). A task with an `id` updates on the next import instead of duplicating.

Tasks open on their own page; Ask on a task opens a new chat that knows the task, its description and its sub-tasks. The chat is listed on the task.

Download a task template from the Tasks tab (the Template button at the top) or Settings → Tasks, where you can also import and export. Task file format:

```json
{"app":"wadner-labs-tasks","version":1,"project":"My project",
 "tasks":[{"id":"stable-id","title":"Task","desc":"What done looks like","due":"2027-01-15",
           "subtasks":[{"id":"stable-id-1","title":"Step one"}]}]}
```

## Security

- No server and no third-party scripts. A strict Content Security Policy allows scripts only from this site and blocks frames, plugins and form posts.
- Everything rendered from data, backups or AI answers is escaped; links in answers must be https; images must be Wadnet's own JPEG/PNG/WebP data.
- Stored files are never opened as HTML or SVG (that would run inside the app); unknown types are downloaded instead.
- Optional app lock (Settings → App lock) that also encrypts everything the app stores on the phone, AI keys included: a random AES-GCM 256 data key, stored only wrapped by a key from your passcode (PBKDF2-SHA-256, 310,000 rounds; the passcode itself is never stored) and, optionally, by a secret that Face ID or Touch ID releases through the phone's passkey (WebAuthn PRF). The app never sees a face or fingerprint. Wrong tries make you wait longer each time. A forgotten passcode means the data can't be decrypted. Saved backups are always encrypted with a password chosen when saving (PBKDF2-SHA-256, 600,000 rounds, AES-GCM 256); older unencrypted backups can still be restored.
- Your AI key is stored only in this browser's storage on the device and sent only to the provider you choose.
- Note: GitHub Pages serves all of one account's project sites from the same origin (`wadnercoding.github.io`). Don't publish another GitHub Pages site from this account that you don't fully trust, because it could read Wadnet's storage. A custom subdomain for Wadnet removes that risk.
