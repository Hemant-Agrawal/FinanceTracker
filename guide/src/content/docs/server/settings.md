---
title: 'Settings'
description: 'Every setting in the .env file, what it does and when you need it.'
---

All settings are in the file `.env`, next to `compose.yaml`. After a change, run:

```bash
docker compose up -d
```

If something is wrong, the app does not start, and `docker compose logs app` names the setting.

## Needed

| Setting             | What it is                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`           | The address people open, exactly as typed in the browser, with the port                                                                       |
| `APP_SECRET`        | Protects logins and encrypts saved cards. At least 32 characters. Never just replace it, see [Change APP_SECRET](../../server/change-secret/) |
| `COMPOSE_PROFILES`  | `bundled-db` starts the Postgres that comes with the app                                                                                      |
| `POSTGRES_PASSWORD` | Password of that Postgres. Letters and numbers only                                                                                           |
| `DATABASE_URL`      | Your own Postgres, instead of the two above                                                                                                   |

## Who can open it

| Setting        | Default     | What it is                                                                                          |
| -------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `APP_PORT`     | `7227`      | The port on this computer. Without a reverse proxy, change it in `APP_URL` too                      |
| `BIND_ADDRESS` | `127.0.0.1` | `127.0.0.1` is only this computer. `0.0.0.0` is everyone on the network                             |
| `TRUST_PROXY`  | `0`         | How many reverse proxies are in front, usually `1`. A wrong number lets visitors fake their address |

## First admin

Without these, the first person who opens the app creates the admin login there. With them, the login is ready before the server answers anyone. Good for installing with a script, or when others can already reach the address.

| Setting          | Default | What it is                                                                                        |
| ---------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `ADMIN_EMAIL`    |         | The email to log in with                                                                          |
| `ADMIN_PASSWORD` |         | At least 10 characters. Put it in single quotes, such as `'pa$$word-123'`, or a `$` in it is lost |
| `ADMIN_NAME`     | `Admin` | The name others see                                                                               |

They count only while nobody has a login. Changing them later changes nothing: use **Settings** in the app, or a [command](../../server/commands/) if you forgot the password. Remove `ADMIN_PASSWORD` after the first start, because anyone who can read the file can read it.

## Features

Admins turn parts of the app on or off [in the app](../../server/people-and-features/#features). Set one here to decide it for the whole server instead: `1` is always on, `0` is always off. Admins see it, but cannot change it.

```bash
FEATURE_REWARDS=0
FEATURE_FUND_PRICES=1
```

| Setting                  | Feature                             | Without a setting |
| ------------------------ | ----------------------------------- | ----------------- |
| `FEATURE_FAMILY_SPACES`  | New family spaces                   | On                |
| `FEATURE_AI`             | AI assistants                       | On                |
| `FEATURE_BILLS`          | Bills and SIPs                      | On                |
| `FEATURE_INVESTMENTS`    | Investments                         | On                |
| `FEATURE_FUND_PRICES`    | Daily price updates of mutual funds | Off               |
| `FEATURE_SPLITTING`      | Splitting with friends              | On                |
| `FEATURE_BUDGETS`        | Budgets                             | On                |
| `FEATURE_VAULT`          | Cards and bank details              | On                |
| `FEATURE_GOALS`          | Goals                               | On                |
| `FEATURE_REPORTS`        | Reports                             | On                |
| `FEATURE_MESSAGES`       | Bank messages                       | On                |
| `FEATURE_REWARDS`        | Card rewards: cashback and points   | On                |
| `FEATURE_HANDOVER`       | Family handover                     | On                |
| `FEATURE_CHECKS`         | Bank check                          | On                |
| `FEATURE_API`            | Access for other programs           | On                |
| `FEATURE_EXCHANGE_RATES` | Daily exchange rates                | Off               |

Turning a feature off hides it. Nothing is deleted. Remove the line, and the choice made in the app counts again.

Under **Server admin**, **Features**, a switch that is set here says so. If it does not, check the spelling.

## Text recognition

For [scans and photos](../../money/read-scans/). Add `ml` to `COMPOSE_PROFILES` to start it on this server.

| Setting      | Default          | What it is                                    |
| ------------ | ---------------- | --------------------------------------------- |
| `ML_URL`     | `http://ml:3003` | Its address, when it runs on another computer |
| `ML_THREADS` | up to 4          | How many processor cores one picture may use  |

## Version

| Setting       | Default  | What it is                           |
| ------------- | -------- | ------------------------------------ |
| `APP_VERSION` | `latest` | Stay on one version, such as `0.3.0` |

## Backups

Turn backups on [in the app](../../server/backups/). These say where they go.

| Setting                    | What it is                                                                        |
| -------------------------- | --------------------------------------------------------------------------------- |
| `BACKUP_FOLDER`            | A folder of your own, best on another disk. User 1000 must be able to write there |
| `BACKUP_DIR_IS_OFF_SERVER` | `true` if that folder is already on another computer                              |
| `BACKUP_S3_ENDPOINT`       | Address of S3-compatible storage, for a second copy                               |
| `BACKUP_S3_REGION`         | Its region, such as `ap-south-1`                                                  |
| `BACKUP_S3_BUCKET`         | A private bucket only for this                                                    |
| `BACKUP_S3_KEY_ID`         | Access key                                                                        |
| `BACKUP_S3_SECRET`         | Secret key                                                                        |

## Email

Optional. Used for backup warnings, reminders, and a message when someone looks at a card you shared.

| Setting     | What it is                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `SMTP_URL`  | Such as `smtp://user:password@smtp.example.com:587`. Special characters must be percent-encoded, for example `@` as `%40` |
| `SMTP_FROM` | The sender, such as `money@example.com`. Needed together with `SMTP_URL`                                                  |

Send yourself a test email under **Server admin**, **Server**.

## Only while changing the secret

`APP_SECRET_OLD` holds the previous secret for a moment. See [Change APP_SECRET](../../server/change-secret/).
