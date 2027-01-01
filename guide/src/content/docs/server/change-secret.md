---
title: 'Change APP_SECRET'
description: 'Encrypt saved cards again with a new secret, or go on after losing the old one.'
---

Do this when someone else may have seen your `APP_SECRET`, for example because `.env` was shared by mistake. Saved cards, bank details, broker keys, handover notes, kept statements, passwords of files and two-factor codes are then encrypted again. Everything else stays as it is.

:::danger
Never just replace `APP_SECRET`. The app then does not start, because it could not read what was saved with the old one.
:::

1. [Make a backup](../../server/backups/), then stop the app:

   ```bash
   docker compose stop richebutler-server
   ```

2. In `.env`, rename `APP_SECRET` to `APP_SECRET_OLD`. Add a new line `APP_SECRET=` with a new value from this command:

   ```bash
   openssl rand -hex 32
   ```

3. Move the data. It changes everything or nothing, and can be run again:

   ```bash
   docker compose run --rm richebutler-server node apps/server/dist/cli.js change-secret
   ```

4. Start the app. Everyone has to log in again:

   ```bash
   docker compose up -d
   ```

5. Make a new backup, remove `APP_SECRET_OLD` from `.env`, and save the new `.env` somewhere safe.

Keep the old secret together with your older backups, because their cards still need it. If someone may have a copy of those backups and of your backup key, treat the cards in them as seen.

## Lost the old one?

You can start again. Saved cards, bank details and passwords of files then have to be entered again, kept statements cannot be opened any more, and two-factor codes are turned off. The command says what is lost, and asks first. Stop the app before you run it:

```bash
docker compose run --rm richebutler-server node apps/server/dist/cli.js lost-secret
```
