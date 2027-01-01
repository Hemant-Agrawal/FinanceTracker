---
title: 'Settings'
description: 'Every setting in the .env file, what it does and when you need it.'
---

All settings are in the file `.env`, next to `docker-compose.yml`. After a change, run:

```bash
docker compose up -d
```

If something is wrong, the app does not start, and `docker compose logs richebutler-server` names the setting.

## Needed

| Setting                           | What it is                                                                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_SECRET`                      | Protects logins and encrypts saved cards. At least 32 characters. Never just replace it, see [Change APP_SECRET](../../server/change-secret/) |
| `DB_PASSWORD`                     | Password of the database. It is not reachable from outside. Change it only before the first start                                             |
| `DB_USERNAME`, `DB_DATABASE_NAME` | Its user and its name. Leave them as they are                                                                                                 |

Everything below is optional. Add a line to `.env` only when you want something else than the default.

## Who can open it

The port, and whether only this computer can open it, are [set in `docker-compose.yml`](../../start/other-ways/#choose-who-can-open-it).

| Setting               | Default | What it is                                                                                                                                                 |
| --------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`             |         | Only for [HTTPS](../../server/https/), or email set up in files. The address people open, exactly as in the browser. When set, signing in works only there |
| `TRUST_PROXY`         | `0`     | How many reverse proxies are in front, usually `1`. A wrong number lets visitors fake their address                                                        |
| `REQUESTS_PER_MINUTE` | `1200`  | How often one visitor may ask, see [Attacks](../../server/attacks/). `0` turns this limit and the one for invite and reset links off                       |

## First admin

Without these, the first person who opens the app creates the admin login there. With them, the login is ready before the server answers anyone. Good for installing with a script, or when others can already reach the address.

| Setting          | Default | What it is                                                                                        |
| ---------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `ADMIN_EMAIL`    |         | The email to log in with                                                                          |
| `ADMIN_PASSWORD` |         | At least 10 characters. Put it in single quotes, such as `'pa$$word-123'`, or a `$` in it is lost |
| `ADMIN_NAME`     | `Admin` | The name others see                                                                               |

They count only while nobody has a login. Changing them later changes nothing: use **Settings** in the app, or a [command](../../server/commands/) if you forgot the password. Remove `ADMIN_PASSWORD` after the first start, because anyone who can read the file can read it.

## Features

Everything is on. Admins turn parts off [in the app](../../server/people-and-features/#features). Set one here to decide it for the whole server instead: `1` is always on, `0` is always off. Admins see it, but cannot change it.

```bash
FEATURE_REWARDS=0
FEATURE_FUND_PRICES=0
```

| Setting                  | Feature                              |
| ------------------------ | ------------------------------------ |
| `FEATURE_FAMILY_SPACES`  | New family spaces                    |
| `FEATURE_AI`             | AI assistants                        |
| `FEATURE_BILLS`          | Bills and SIPs                       |
| `FEATURE_INVESTMENTS`    | Investments                          |
| `FEATURE_FUND_PRICES`    | Daily price updates of mutual funds  |
| `FEATURE_SPLITTING`      | Splitting with friends               |
| `FEATURE_BUDGETS`        | Budgets                              |
| `FEATURE_VAULT`          | Cards and bank details               |
| `FEATURE_GOALS`          | Goals                                |
| `FEATURE_REPORTS`        | Reports                              |
| `FEATURE_MESSAGES`       | Bank messages                        |
| `FEATURE_GMAIL`          | Bank mail from Gmail                 |
| `FEATURE_REWARDS`        | Card rewards: cashback and points    |
| `FEATURE_HANDOVER`       | Family handover                      |
| `FEATURE_BROKERS`        | Broker connections                   |
| `FEATURE_CHECKS`         | Bank check                           |
| `FEATURE_API`            | Access for other programs            |
| `FEATURE_EXCHANGE_RATES` | Daily exchange rates                 |
| `FEATURE_UPDATE_CHECK`   | Notice for admins about new versions |

Turning a feature off hides it. Nothing is deleted. Remove the line, and the choice made in the app counts again.

Under **Settings**, **Features**, a switch that is set here says so. If it does not, check the spelling.

## Text recognition

For [scans and photos](../../money/read-scans/). It runs on your server and sends nothing out. [Turn it off](../../money/read-scans/#turn-it-off) if memory is short.

| Setting      | Default                | What it is                                    |
| ------------ | ---------------------- | --------------------------------------------- |
| `ML_URL`     | the one on this server | Its address, when it runs on another computer |
| `ML_THREADS` | up to 4                | How many processor cores one picture may use  |

## Version

| Setting       | Default  | What it is                           |
| ------------- | -------- | ------------------------------------ |
| `APP_VERSION` | `latest` | Stay on one version, such as `0.3.0` |

## Your own Postgres

Only for [a database that you run yourself](../../start/other-ways/#use-your-own-postgres).

| Setting        | Default    | What it is                                                   |
| -------------- | ---------- | ------------------------------------------------------------ |
| `DB_HOSTNAME`  | `database` | Its address. Change it in `docker-compose.yml`               |
| `DB_PORT`      | `5432`     | Its port                                                     |
| `DATABASE_URL` |            | The whole address in one line, instead of all `DB_` settings |

## Backups

Turn backups on [in the app](../../server/backups/). They stay on this server, unless you choose a place here. S3 is never needed.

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

Optional. Used for invites, forgotten passwords, reminders, backup warnings, and a message when someone looks at a card you shared.

Set it up in the app, under **Settings**, **Email and status**:

1. Enter the **Mail server**, its **Port** and the **Encryption**. Your email provider lists them under SMTP.
2. Enter the **User name** and **Password**. Gmail and some others need an app password.
3. Enter the **Sender**, such as `RicheButler <money@example.com>`.
4. Enter the **Address for links in emails**, where people open the app. With an `APP_URL`, that one is used.
5. Choose **Send a test and save**. It is only saved when the mail server takes the test email.

It counts at once, without a restart. The password is stored encrypted, and is never shown again. Outside your own network, the connection has to be encrypted.

Under **Email templates**, an admin can write own words for invites, new passwords and payment reminders. The **Preview** below shows the email with made-up names while you type. **Reset to default** brings the first ones back.

### In files instead

For servers that are installed by a script. What an admin saves in the app takes the place of these.

| Setting     | What it is                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `SMTP_URL`  | Such as `smtp://user:password@smtp.example.com:587`. Special characters must be percent-encoded, for example `@` as `%40` |
| `SMTP_FROM` | The sender, such as `money@example.com`. Needed together with `SMTP_URL`, and so is `APP_URL`, for the links in emails    |

## Only while changing the secret

`APP_SECRET_OLD` holds the previous secret for a moment. See [Change APP_SECRET](../../server/change-secret/).
