---
title: 'Update'
description: 'Get the newest version, stay on one, or go back.'
---

1. [Make a backup](../../server/backups/), and look at what changed in the [releases](https://github.com/Hemant-Agrawal/RicheButler/releases).
2. Then run this in the folder with `docker-compose.yml`:

   ```bash
   docker compose pull && docker compose up -d
   ```

The database is updated on start. If that fails, the app does not start, and the log says why.

Do this at least once a month, also when there is no new version of the app. It brings security fixes for Postgres too. Nothing updates itself, on purpose: a person should make a backup first.

## Stay on one version

Set it in `.env`:

```ini
APP_VERSION=0.3.0
```

## Go back

An older version cannot use a database that a newer one has changed, so setting `APP_VERSION` back is not enough. Install the older version on another computer, and [restore the backup](../../server/restore/) you made before the update there. If an update gave you trouble, please also [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues).

## Coming from 0.3.3 or older

Your `compose.yaml` keeps working, and you can leave it as it is. Newer versions have a shorter file with another name, `docker-compose.yml`. To change to it:

1. [Make a backup](../../server/backups/).
2. In the same folder, delete `compose.yaml` and save the new [`docker-compose.yml`](../../start/install/#step-1-get-two-files) there. Keep your `.env` as it is.
3. Start it once like this, which also removes the containers with the old names:

   ```bash
   docker compose pull && docker compose up -d --remove-orphans
   ```

Your data stays where it is. The new file opens the app to your whole network, unless `.env` has a `BIND_ADDRESS`. If only a reverse proxy or this computer should reach it, add `BIND_ADDRESS=127.0.0.1` before step 3. An `APP_URL` in `.env` keeps working as before. Without HTTPS and email you can delete it, and then sign in at every address.

If you changed the old file yourself, make the same changes in the new one. With your own Postgres, also [remove the one that comes with it](../../start/other-ways/#use-your-own-postgres).

If you installed with the single file `docker-compose.example.yml`, keep that file. Its data is under other names, so the new file would not find it.

Two features used to start off, and are on now unless an admin has chosen: daily fund prices from amfiindia.com, and daily exchange rates from the European Central Bank. Turn them off under **Server admin**, **Features**.

### Coming from 0.1.0

Until then the app was called FinanceTracker, and its `compose.yaml` looks for new versions under the old name. It finds none. So here the new file is needed: follow the steps above.
