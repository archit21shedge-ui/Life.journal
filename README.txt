LIFE — Version 0.2 security prototype

WHAT THIS VERSION DOES
- Password-protected journal.
- Encrypts diary entry content and attached media before storing them in IndexedDB.
- Adds encrypted backup export and restore.
- Backup files use a separate password and AES-256-GCM encryption with a PBKDF2-SHA-256 derived key.
- Restore verifies the original LIFE journal password before replacing local data.
- Existing offline app shell remains available.

IMPORTANT LIMITATIONS
- This is an early prototype, not a security-audited product.
- Backup and restore must be tested with dummy entries before relying on them.
- Keep at least two copies of a backup in safe locations. The backup password cannot be recovered.
- Restore REPLACES all current LIFE data on the device. Export a fresh backup first if you need to preserve current data.
- Restore requires the LIFE journal password that was active when the backup was created.
- Large media collections may exceed memory or browser/WebView storage limits. Keep test backups small.
- The browser/WebView download and share behavior can vary by Android version. Verify that the backup file was actually saved.
- If you forget the journal password and have no valid backup plus its password, encrypted journal data may be unrecoverable.
- This version does not include biometric unlock, native reminders, calendar, habit tracker, goals, gratitude, search, or a security audit.
- Google Fonts are loaded externally by the stylesheet; remove or bundle them for a fully offline experience.

ANDROID BUILD
- The GitHub Actions workflow builds a debug APK.
- Debug APKs built on different cloud runners may have different signing keys. Do not assume a later debug APK can update an earlier installation.
- Before replacing an installed APK, preserve any data you need and plan a stable signing key for future release builds.
- The current Android app uses a WebView to display the LIFE interface; it is not a fully native Kotlin UI.

BACKUP TEST
1. Create a journal using dummy data.
2. Save a test entry and a small test image.
3. Choose Create encrypted backup and set a separate backup password (12+ characters).
4. Confirm the file exists in Downloads or save it using Android's share sheet.
5. Delete only the dummy entry after confirming the backup file is safe.
6. Choose Restore from backup, select the .life-backup file, enter the backup password, then enter the original LIFE journal password.
7. Confirm that the entry and media return.
8. Do not use real personal memories until this process has been tested successfully.

PRIVACY
The hosting service serves app code. Journal content is intended to remain in the app's local IndexedDB database. No cloud sync or automatic cloud backup is implemented.
