# Wadnet

A personal assistant web app for your phone: search, notes, reminders and AI answers from your own data.

This repository holds only the app's code. It contains no personal data. You load your own data file on your phone, where it stays in the app's local storage. To start, answer the short setup questions on the first screen, or load a data file (Settings → Your data, where you can also download a template). Either can be edited or removed later; a data file can be disconnected without touching the file. AI requests go from the phone straight to the provider you choose, with your own key. There is no server.

## Security

- No server and no third-party scripts. A strict Content Security Policy allows scripts only from this site and blocks frames, plugins and form posts.
- Everything rendered from data, backups or AI answers is escaped; links in answers must be https; images must be Wadnet's own JPEG/PNG/WebP data.
- Stored files are never opened as HTML or SVG (that would run inside the app); unknown types are downloaded instead.
- Optional app lock (Settings → App lock) that also encrypts everything the app stores on the phone, AI keys included: a random AES-GCM 256 data key, stored only wrapped by a key from your passcode (PBKDF2-SHA-256, 310,000 rounds; the passcode itself is never stored) and, optionally, by a secret that Face ID or Touch ID releases through the phone's passkey (WebAuthn PRF). The app never sees a face or fingerprint. Wrong tries make you wait longer each time. A forgotten passcode means the data can't be decrypted. Saved backups are always encrypted with a password chosen when saving (PBKDF2-SHA-256, 600,000 rounds, AES-GCM 256); older unencrypted backups can still be restored.
- Your AI key is stored only in this browser's storage on the device and sent only to the provider you choose.
- Note: GitHub Pages serves all of one account's project sites from the same origin (`wadnercoding.github.io`). Don't publish another GitHub Pages site from this account that you don't fully trust, because it could read Wadnet's storage. A custom subdomain for Wadnet removes that risk.
