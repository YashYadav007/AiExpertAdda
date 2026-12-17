# Handover

The administrator operates the site in four steps. Install with `scripts\setup.cmd`, create the initial administrator with `scripts\create-admin.cmd`, start with `scripts\start.cmd`, then create student accounts from the Administration page.

Distribute passwords through an approved channel. Use the Administration page to reset a forgotten password or deactivate a departing student. Both actions revoke the student’s existing sessions. An administrator can be created or replaced through the local console by someone with access to the host. Protect that access.

Back up SQLite using `scripts\backup.cmd` to an access-controlled location. Test restoration into a new local path before changing the live `ADDA_DB` setting. A snapshot can include password hashes, account identities and private notes. Keep these files out of Git. Retain the previous database during recovery.

For upgrades, stop the app, create a backup, update the project checkout and run the setup script again. Migration files are applied in order and tracked in the database. If a release must be rolled back after schema changes, restore the compatible pre-upgrade backup.

See [Windows and network setup](README.md) and the [interactive lab inventory](PROJECT_STATE.md).

## Updating a working installation

From the repository folder in Windows Command Prompt, stop the existing server and run the following commands. Check that the backup succeeded before pulling.

```bat
scripts\backup.cmd
git pull --ff-only
scripts\setup.cmd
scripts\start.cmd
```

Keep the existing local database and environment file. Sign in with the same account. The new migration and import run automatically. A full database backup now includes responses, written work, exposure history, answer snapshots and mastery estimates. Restrict access accordingly.

## Checking a release

Open **Tests** and choose a ten-question skill practice with written questions included. Check an answer, wait for **Saved**, then refresh. The checked item should be locked and its explanation visible. In exam mode explanations appear only after confirmation. Open **My progress** to access submitted reviews or resume unfinished work.

Edit questions in the matching skill file. Keep the ID and row position stable and increase the version after edits. Run `python -m backend.bank` from the repository root in the project environment. Review similarity warnings and inspect answer keys in context. Apply valid changes with `python -m backend.bank --import`. Existing attempts retain the content and order they started with.

The repository is public. Anyone can inspect practice keys in GitHub. Use this bank for learning, and keep any future secure examination material in a separate access-controlled system.
