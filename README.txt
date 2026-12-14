LIFE — Version 0.1 starter project

WHAT THIS VERSION DOES
- Creates a password-protected journal.
- Derives an AES-256-GCM key from your password using PBKDF2.
- Encrypts diary text, mood and attached photo/video/audio data before storing them in IndexedDB.
- Stores data in the browser on this device.
- Shows saved entries and media after unlocking.
- Includes a basic offline app shell through a service worker.

IMPORTANT LIMITATIONS
- This is an early prototype, not a security-audited product.
- The first version has no export/restore backup yet. Do not store irreplaceable memories until backup/restore is implemented and tested.
- If you forget your password, there is no recovery process yet.
- Browser/device storage can be cleared or evicted. Keep the app data intact.
- Large videos may exceed browser storage limits. Start with short test clips.
- The first load needs internet to fetch the optional Google Fonts; the app itself does not require an account.
- Biometric unlock, reliable scheduled reminders, calendar, habit tracker, goals, gratitude, search and native Android packaging are planned for later versions.
- This is not independently security audited. Do not treat it as a vault for highly sensitive material yet.

RUNNING LOCALLY
The service worker requires HTTPS or localhost. For a phone-only workflow, publish these static files to a private GitHub repository and enable GitHub Pages, or use a trusted static host. The host serves only the app code. Journal data stays in the browser's local IndexedDB.

SECURITY NOTES
- Never share your journal password.
- Avoid clearing Chrome site data for the deployed site.
- Test on dummy entries first.
- Before relying on LIFE, implement and test encrypted export and restore.
