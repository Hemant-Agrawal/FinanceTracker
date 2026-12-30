---
title: 'Backups'
description: 'Save everything once a day in an encrypted file that only you can open.'
---

## Turn them on

1. Open **Server admin**, then the **Server** tab, and choose **Create backup key**.
2. Save the key in a password manager or on paper, **not on the server**.
3. Enter the last 6 characters from your copy. That proves you saved it.

:::danger
Without this key, no one can open your backups. The server keeps only the half that can create them.
:::

After that the app saves everything once a day, and keeps the last **7 days and 4 weeks**.

## Save these too

- **Your `.env` file.** It is not part of the backup. Saved cards need its `APP_SECRET`.
- **The backup key.**

## Keep a copy elsewhere

Everything stays on your own server, also the backups. No cloud storage is needed. But if the disk breaks, both are gone, so a second place is a good idea. Add one of these to `.env`:

**A folder on another disk or network drive:**

```bash
mkdir -p /mnt/backups && sudo chown 1000 /mnt/backups
```

```ini
BACKUP_FOLDER=/mnt/backups
```

If that folder is on another computer, also set `BACKUP_DIR_IS_OFF_SERVER=true`.

**S3-compatible storage,** only if you want a second copy there:

```ini
BACKUP_S3_ENDPOINT=https://s3.ap-south-1.amazonaws.com
BACKUP_S3_REGION=ap-south-1
BACKUP_S3_BUCKET=my-private-bucket
BACKUP_S3_KEY_ID=...
BACKUP_S3_SECRET=...
```

Then run `docker compose up -d`.

## Make one now

Before an update, for example:

```bash
docker compose exec richebutler-server node apps/server/dist/cli.js backup
```

## Check that they work

See the list, and check that the newest opens with your key:

```bash
docker compose run --rm richebutler-server node apps/server/dist/cli.js backups
```

```bash
docker compose run --rm richebutler-server node apps/server/dist/cli.js check-backup latest
```

Admins see a warning when a backup fails or is older than two days, and get an email if [email is set up](../../server/settings/). A server that is switched off cannot warn you, so look in now and then.

Once in a while, [restore one](../../server/restore/) on another computer. Only then do you know that it works.
