---
title: 'Troubleshooting'
description: 'What to check when the app does not start, nobody can sign in, or something looks wrong.'
---

First look at the state and the log. They name most problems.

```bash
docker compose ps
```

```bash
docker compose logs richebutler-server --tail 50
```

## It does not start

| What you see                                              | Why, and what to do                                                                                                                                                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Settings need fixing`                                    | The lines below it name each setting. For `APP_SECRET`, do [step 2](../../start/install/#step-2-fill-in-the-secret), and check that the file is called `.env`, in the same folder. See [Settings](../../server/settings/) |
| `unknown shorthand flag: 'd'`, or `'name' does not match` | Docker is too old, or came from your Linux without Compose. Install it from [Docker's own guide](https://docs.docker.com/engine/install/). The command is `docker compose`, not `docker-compose`                          |
| `port is already allocated`                               | Another program uses the port. In `docker-compose.yml`, change `7227:3000` to `7228:3000`, and open port 7228                                                                                                             |
| `password authentication failed`                          | The database is from an earlier install with another `DB_PASSWORD`. Find that `.env`. Do not delete the volume, it holds your data                                                                                        |
| Something about `APP_SECRET`                              | It does not fit the data. Put the right one back, or see [Change APP_SECRET](../../server/change-secret/)                                                                                                                 |

## Signing in

**The page opens, but signing in fails.** If `.env` has an `APP_URL`, it must be exactly the address in the browser: `http` or `https`, the name and the port. Without HTTPS you do not need it, unless `SMTP_URL` is set, so delete the line. Behind a reverse proxy you need it.

**It works on the server, but not on other devices.** The port in `docker-compose.yml` starts with `127.0.0.1:`, `.env` has `BIND_ADDRESS=127.0.0.1` from an older version, or a firewall blocks the port.

**Someone forgot their password.** With email set up, **Forgot password?** on the sign-in page sends them a link. Otherwise an admin creates a reset link under **Settings**, **User management**. If you are the only admin, run:

```bash
docker compose exec richebutler-server node apps/server/dist/cli.js reset-password you@example.com
```

**Passkeys stopped working.** They belong to the address of the server. After a new address, log in with your password and add them again.

**Someone lost their phone and backup codes.** This turns off their two-factor codes. They still need their password:

```bash
docker compose exec richebutler-server node apps/server/dist/cli.js two-factor-off you@example.com
```

## Numbers look wrong

**Spending is twice as high.** A credit card bill was added as spent. Change it to **moved**, from the bank to the card.

**A total is too low.** Look at the buttons for the space above it. The page may show only one space.

**A balance does not match the bank.** See [Check your balance](../../money/check-balance/).

**An account goes far below zero after an import.** The balance you entered at the start was not right for that day. Check the account against the bank.

## Files and messages

**A PDF shows no transactions.** It may be a scan. Try CSV or Excel from your bank instead.

**Bank messages do not arrive.** Open the address on your phone, without Wi-Fi. If the app does not open, the messages cannot get through either. In **Settings**, **Bank messages** you see when the last one came.

**Emails do not arrive.** Send a test under **Settings**, **Email and status**, and look in spam.

## The icon or a page looks old

Browsers keep them for a while. Close the tab and open it again. An installed app may have to be removed and added again.

## Still stuck?

[Open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues) with what you did, what you saw, and the version from **Settings**, **Email and status**. Remove names, addresses, amounts and secrets from logs first.
