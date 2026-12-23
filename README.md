# Wadnet

A personal assistant web app for your phone: search, notes, reminders and AI answers from your own data.

This repository holds only the app's code. It contains no personal data. You load your own data file on your phone, where it stays in the app's local storage. To start, answer the short setup questions on the first screen, or load a data file (Settings → Your data, where you can also download a template). Either can be edited or removed later; a data file can be disconnected without touching the file. AI requests go from the phone straight to the provider you choose, with your own key. There is no server.

## Personal and Team

The switch in the header changes the whole app between two spaces: feed, notes, chat, reminders and tasks. Each space keeps its own items (`S.space` and `dk()` in `app.js`; Team's are stored under `team:` keys). Each side has a light: green when its data is connected (a data file or profile; a GitHub repo or Team sharing). In Team, the AI doesn't get the personal data file, profile, items or memory store.

What keeps the sides apart: every AI question is built from the current space only (`context()`, `owner()`, `buildDocs()`); chats and the unsent message (`S.draft`) belong to a space; you can't switch while an answer is being written; tools, MCP servers, presets and webhooks each have a side (`sp`: me, team or both, checked by `cxHere()`); the memory store holds personal items only; and `team.js` reads `SP.team`, never `S`.

## Team sharing

`team.js` keeps Team notes, tasks (with comments) and reminders the same on every teammate's phone, through the team owner's own Supabase project. Settings → Team sharing makes the setup SQL (`tmSQL`), one-time invites (stored as hashes, 7 days) and the member list. Phones sign in anonymously; joining needs an invite. The tables have row-level security on and no grants: everything goes through functions that check membership. `wl_sync` sends changes and returns what is newer in one call. An item changed by someone else first comes back as a conflict and is merged field by field (`tmMerge`); if both sides rewrote a note or a description, both versions are kept. Chats, attachments, pins and keys are never sent.

## Feed

`feed.js`. With the Web button on, answers from Claude, ChatGPT and DeepSeek Flash can search the web, show numbered sources, and turn those sources into cards. Three steps:

1. **Find:** `callAI` collects the pages the search returned (`webText`, `webOpenAI`). Gemini is left out: Google's terms don't allow keeping its search links.
2. **Shape:** in the same answer, the AI writes a short title, one sentence, a topic, optional key points and a quiz (`webSys`). No second AI call.
3. **Check:** `fdAdd` drops any address the search didn't return, and `fdKind` sets the kind from the address: text, video, music or image. A picture, video or song with two or more key points is mixed. Quizzes are checked and their choices shuffled. If the AI writes no cards, the cited pages are used as they are.

Comments are in `talk.js`. Any card takes comments (`it.cms`); `@` lists every connected chat model, and each one mentioned answers under the card, one at a time. A mention sends only that card and its comments, never the data file, notes or chats.

Pictures come only from YouTube thumbnails and Wikipedia or Wikimedia. Players load on tap, from the few hosts named in the page's security policy. The kinds and their colours follow Fami's home feed; its lesson (summary, video, three questions) is where mixed and quiz come from. Cards belong to the space you asked from and stay on the phone.

## Offline

`sw.js` keeps a full copy of the app, so it opens with no internet after the first visit. The saved copy is always used first and a new version is downloaded whole in the background, so files never mix versions. **Change `V` in `sw.js` with every release**, or phones keep the old copy. Without internet, a question for the AI searches the phone instead and stays in the box.

## Logo and center button

The font is Inter (`fonts/inter.woff2`, SIL Open Font License), in the app itself so nothing loads from elsewhere.

The logo is the `#wlMark` symbol at the top of `index.html`, traced from the logo artwork; the files in `icons/` are drawn from the same shape. The round button in the bottom bar (`center.js`) opens the chat and shows the AI's state from any page: idle, running, listening, completed, feedback, error, syncing or offline. In the chat it toggles voice typing, which uses the browser's own speech recognition and never sends a message by itself. Motion stops when the phone asks for reduced motion.

## Terms and privacy

`legal.js` holds the Terms and Privacy Policy in all three languages. Update `LEGAL_DATE` when the text changes.

## Notes and reminders

Notes are full-width rows grouped like iPhone Notes: Pinned, Today, Yesterday, Previous 7 Days, Previous 30 Days, then months and years. Swipe a row right to pin it, or left to show Delete (with Undo). Tap it to open the note full screen, and tap the back arrow to save and go back. Ask sits on each row and inside the note.

Reminders show as a list or a month calendar, with a search bar. Tap a reminder to edit it, give it a priority (Low !, Medium !!, High !!!) or a colored flag, and filter by Flagged or High priority. Tap a day to see and add that day's reminders. Settings → Reminders sets which view opens first (Calendar unless you change it). Every reminder has Ask.

## Settings

Settings are grouped: General (Appearance: System, Light or Dark; Language), AI, Your data, Tasks & reminders, Privacy & security, Connections and About. Each section opens and closes, and the search box at the top finds any setting. Help, at the top of Settings, is a searchable page of short topics in all three languages; its text is in `help.js`. Connections holds team jobs, outbound webhooks, MCP servers, custom tools, presets and your own memory store (see below).

Light mode is a white page with black type, green actions, gray fills and pill buttons. Its shape rules sit under `[data-mode=light]` in `index.html`, so they never touch dark mode.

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

## Team jobs

In Team, the Tasks page shows a GitHub repo's paid jobs to everyone who connects the same repo (`jobs.js`). GitHub is the one shared record; there is no server.

- A job is an issue with the job label (`job` unless changed). `Fee: $85`, `Time:`, `Level:` and `Area:` lines and a checklist of steps in the issue fill in the card. Without a token, only people who run the repo can add the label, so nobody else can post a job.
- What happens to a job is written as comments: `/claim`, `/submit <pull request link>`, `/release`, and from the owner `/reopen` and `/paid 85 @name`. People can write them on github.com too.
- `/paid` and `/reopen` count only from the repo's owner, and a hand-in counts only from the person who has the job.
- A claim waits until the owner taps "Give to". Someone who already has write access to the repo gets the job right away.
- The app records payments; it never sends money. The owner can export them as a CSV file.
- Tokens: none is needed to see a public repo (GitHub allows 60 reads an hour); the buttons then copy the comment and open GitHub. The owner uses a fine-grained token for that repo only (Issues: read and write). GitHub accepts only classic tokens from people outside the repo.
- `?jobs=owner/repo` on the app's address opens the setup with that repo filled in. In a repo where others have write access, they can edit an issue's fee, so check it before you pay.

## Connections

`connect.js`. Everything here is stored on the phone, encrypted with the rest when the app lock is on.

- **MCP servers:** Streamable HTTP, with a token if needed. The server must be on https and allow the app's address (CORS). Every tool call shows what will be sent and asks first; you can let a server you trust run its read-only tools without asking.
- **Custom tools:** a URL, method, headers and JSON body with `{inputs}`. The server part of the address is fixed, so a model can't send a call somewhere else.
- **Presets:** instructions, a model and an optional JSON Schema. The answer is checked against the schema and corrected once if it doesn't match. A fast model can pull the data out before the main model answers.
- **Memory store:** Supabase (pgvector) or Qdrant, with OpenAI, Gemini or compatible embeddings. The Supabase table is closed to everyone; three functions check a random password that only the phone has. Use the publishable key, never a secret key. Only the notes, tasks and chats you tick are sent.
- **Outbound webhooks:** Slack, Discord or any https address that allows the app (CORS). JSON posts carry an `id` that stays the same on a retry and, with a signing secret, an `x-wadner-signature: sha256=…` HMAC of the body. They are sent only while the app is open.

## Security

- No server and no third-party scripts. A strict Content Security Policy allows scripts only from this site and blocks frames, plugins and form posts.
- Everything rendered from data, backups or AI answers is escaped; links in answers must be https; images must be Wadnet's own JPEG/PNG/WebP data.
- Stored files are never opened as HTML or SVG (that would run inside the app); unknown types are downloaded instead.
- Optional app lock (Settings → App lock) that also encrypts everything the app stores on the phone, AI keys included: a random AES-GCM 256 data key, stored only wrapped by a key from your passcode (PBKDF2-SHA-256, 310,000 rounds; the passcode itself is never stored) and, optionally, by a secret that Face ID or Touch ID releases through the phone's passkey (WebAuthn PRF). The app never sees a face or fingerprint. Wrong tries make you wait longer each time. A forgotten passcode means the data can't be decrypted. Saved backups are always encrypted with a password chosen when saving (PBKDF2-SHA-256, 600,000 rounds, AES-GCM 256); older unencrypted backups can still be restored.
- Tool results, MCP answers, GitHub issues and memory matches are treated as data: escaped on screen, capped in size, and marked as information, not instructions, for the model.
- Your AI key is stored only in this browser's storage on the device and sent only to the provider you choose.
- Note: GitHub Pages serves all of one account's project sites from the same origin (`wadnercoding.github.io`). Don't publish another GitHub Pages site from this account that you don't fully trust, because it could read Wadnet's storage. A custom subdomain for Wadnet removes that risk.
