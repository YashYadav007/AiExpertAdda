# Handover

The administrator operates the site in four steps. Install with `scripts\setup.cmd`, create the initial administrator with `scripts\create-admin.cmd`, start with `scripts\start.cmd`, then create student accounts from the Administration page.

Distribute passwords through an approved channel. Use the Administration page to reset a forgotten password or deactivate a departing student. Both actions revoke the student’s existing sessions. An administrator can be created or replaced through the local console by someone with access to the host. Protect that access.

Back up SQLite using `scripts\backup.cmd` to an access-controlled location. Test restoration into a new local path before changing the live `ADDA_DB` setting. A snapshot can include password hashes, account identities and private notes. Keep these files out of Git. Retain the previous database during recovery.

For upgrades, stop the app, create a backup, update the project checkout and run the setup script again. Migration files are applied in order and tracked in the database. If a release must be rolled back after schema changes, restore the compatible pre-upgrade backup.

See [Windows and network setup](README.md) and the [interactive lab inventory](PROJECT_STATE.md).
