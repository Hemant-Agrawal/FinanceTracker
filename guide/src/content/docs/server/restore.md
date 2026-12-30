---
title: 'Restore a backup'
description: 'Bring your data back, on the same server or a new one.'
---

You need your **backup key**, and the `.env` of the time when the backup was made.

:::caution
Restoring replaces all data in the app with the backup. This cannot be undone.
:::

## On the same server

1. Stop the app:

   ```bash
   docker compose stop richebutler-server
   ```

2. Restore the newest backup, or put a name from the list instead of `latest`:

   ```bash
   docker compose run --rm richebutler-server node apps/server/dist/cli.js restore latest
   ```

   It asks for your key, and asks again before it replaces existing data. If anything fails, your current data stays as it was.

3. Start the app. Everyone has to log in again:

   ```bash
   docker compose start richebutler-server
   ```

To see the names of your backups:

```bash
docker compose run --rm richebutler-server node apps/server/dist/cli.js backups
```

## On a new server

1. Get `docker-compose.yml` as when you [install](../../start/install/).
2. Put your saved `.env` next to it. If it has an `APP_URL` and the address is new, change it.
3. Put the backup file into the `BACKUP_FOLDER`, or keep the same S3 settings if you use them.
4. Run the restore command from above, then:

   ```bash
   docker compose up -d
   ```

## The app does not start afterwards

The backup was probably made with another `APP_SECRET`. Put that one in `.env` as `APP_SECRET_OLD`, and follow [Change APP_SECRET](../../server/change-secret/) from step 3.

## Without this app

The files are standard [age](https://age-encryption.org) encryption around compressed SQL. You can open them on any computer:

```bash
age -d -i key.txt richebutler-2026-12-25T023000Z.sql.gz.age | gunzip
```

Older files start with `financetracker`, the app's old name. They work the same way.
