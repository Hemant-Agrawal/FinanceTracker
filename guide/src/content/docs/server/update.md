---
title: 'Update'
description: 'Get the newest version, stay on one, or go back.'
---

Admins see **Update available** in the menu when a newer version is out. It opens what changed since yours. They also get one notification for each new version, under the bell and on [phones that show them](../../phone/install-on-phone/#notifications). For that, the server asks github.com once a day, and sends nothing about itself. **Update notice** under **Settings**, **Features** turns it off.

Which version runs is under **Settings**, **About**, for everyone who can sign in. The menu behind your picture shows it too. Admins can choose **Check for updates** there, instead of waiting for the daily look.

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
APP_VERSION=0.3.11
```

## Go back

An older version cannot use a database that a newer one has changed, so setting `APP_VERSION` back is not enough. Install the older version on another computer, and [restore the backup](../../server/restore/) you made before the update there. If an update gave you trouble, please also [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues).

## Coming from 0.3.4 or older

**You do not have to change your files.** Update as above, and everything keeps working, also when your file is still called `compose.yaml`.

Newer files are shorter, and use the name `richebutler` instead of `financetracker`, the app's old name. Because of that they start with an empty database, unless you say where your data is. To change to them:

1. [Make a backup](../../server/backups/).
2. In your folder, stop the app **with the old file**. Do not skip this, and do not add `-v`:

   ```bash
   docker compose down
   ```

3. Rename the old file to `old-compose.yaml`, and save the new [`docker-compose.yml`](../../start/install/#step-1-get-two-files) in its place.
4. Save this next to it as `docker-compose.override.yml`. It says where your data is:

   ```yaml
   volumes:
     postgres-data:
       external: true
       name: financetracker_database
     backups:
       external: true
       name: financetracker_backups
   ```

5. In `.env`, rename `POSTGRES_PASSWORD` to `DB_PASSWORD` and keep its value. Then add:

   ```ini
   DB_USERNAME=financetracker
   DB_DATABASE_NAME=financetracker
   ```

6. Start it:

   ```bash
   docker compose pull && docker compose up -d
   ```

If the app asks you to create the first login, it did not find your data. Nothing is lost: run `docker compose down`, and check steps 4 and 5.

**The new file opens the app to your whole network, and no longer reads `BIND_ADDRESS` and `APP_PORT` from `.env`.** If only a reverse proxy or this computer should reach it, change `7227:3000` to `127.0.0.1:7227:3000` in it before step 6. With another port, change the first number. With your own Postgres, [remove the one that comes with it](../../start/other-ways/#use-your-own-postgres).

If you installed with the single file `docker-compose.example.yml`, write `richebutler` instead of `financetracker` everywhere above. You had no `.env` then, so create one, and copy `APP_SECRET` and the password from the old file.

Since 0.3.4, daily fund prices from amfiindia.com and daily exchange rates from the European Central Bank are on, unless an admin has chosen. Turn them off under **Settings**, **Features**.

### Coming from 0.1.0

Until then the app was called FinanceTracker, and its `compose.yaml` looks for new versions under the old name. It finds none. So here you do need the new file: follow the steps above.
