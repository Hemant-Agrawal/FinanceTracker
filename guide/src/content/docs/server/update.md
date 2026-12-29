---
title: 'Update'
description: 'Get the newest version, stay on one, or go back.'
---

1. [Make a backup](../../server/backups/), and look at what changed in the [releases](https://github.com/Hemant-Agrawal/RicheButler/releases).
2. Then run this in the folder with `compose.yaml`:

   ```bash
   docker compose pull && docker compose up -d
   ```

The database is updated on start. If that fails, the app does not start, and the log says why.

Do this at least once a month, also when there is no new version of the app. It brings security fixes for Postgres too. Nothing updates itself, on purpose: a person should make a backup first.

## Stay on one version

Set it in `.env`:

```ini
APP_VERSION=0.2.0
```

## Go back

An older version cannot use a database that a newer one has changed, so setting `APP_VERSION` back is not enough. Install the older version on another computer, and [restore the backup](../../server/restore/) you made before the update there. If an update gave you trouble, please also [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues).

## Coming from 0.1.0

Until then the app was called FinanceTracker, and its `compose.yaml` looks for new versions under the old name. It finds none.

1. Make a backup.
2. In the same folder, replace that file once:

   ```bash
   curl -fsSLO https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/compose.yaml
   ```

3. Keep your `.env` as it is, and update as above. Your data stays where it is.
