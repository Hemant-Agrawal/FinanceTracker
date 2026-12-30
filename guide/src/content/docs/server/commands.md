---
title: 'Commands'
description: 'Every command you can run on the server, on one page.'
---

Run these in the folder with `docker-compose.yml`. If your file is still called `compose.yaml`, write `app` instead of `richebutler-server`, or [get the new file](../../server/update/#coming-from-033-or-older).

## While the app runs

```bash
docker compose exec richebutler-server node apps/server/dist/cli.js COMMAND
```

| Command                  | What it does                                           |
| ------------------------ | ------------------------------------------------------ |
| `reset-password <email>` | Prints a link for setting a new password               |
| `two-factor-off <email>` | Turns off two-factor codes for someone who lost them   |
| `backup`                 | Makes a backup now                                     |
| `backups`                | Lists backups, newest first                            |
| `check-backup <file>`    | Checks that a backup is complete and your key opens it |

## While the app is stopped

Stop it with `docker compose stop richebutler-server`, then:

```bash
docker compose run --rm richebutler-server node apps/server/dist/cli.js COMMAND
```

| Command          | What it does                                                   | Read first                                       |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------ |
| `restore <file>` | Replaces all data with a backup                                | [Restore a backup](../../server/restore/)        |
| `change-secret`  | Moves saved cards and codes from the old secret to the new one | [Change APP_SECRET](../../server/change-secret/) |
| `lost-secret`    | Goes on with a new secret when the old one is lost             | [Change APP_SECRET](../../server/change-secret/) |

`<file>` is a name from the list, or `latest`.

## Look and control

```bash
docker compose ps
```

```bash
docker compose logs richebutler-server --tail 50
```

```bash
docker compose restart richebutler-server
```

:::danger
Never run `docker compose down -v`. The `-v` deletes your database and backups.
:::
