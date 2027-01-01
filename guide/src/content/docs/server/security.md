---
title: 'Security'
description: 'How your data is protected, and what you have to take care of yourself.'
---

## What the app does

- **Nobody can sign up alone.** The first person to open a new server becomes its admin, everyone else needs an invite. So create your login right after the first start: everyone on your network can open the page.
- **Passwords** are stored only as hashes. Two-factor codes are optional and recommended. Passkeys work instead of both.
- **Sign-in is limited** to 5 tries a minute. Ten wrong two-factor codes lock the login for 15 minutes.
- **Floods and guessing are slowed down,** and large files are only taken from people who are logged in. See [Attacks](../../server/attacks/).
- **Cards, bank details, [broker keys](../../wealth/brokers/) and the [family handover](../../together/handover/)** are encrypted one by one, with a key made from your `APP_SECRET`. So are the [originals of imported statements](../../money/kept-statements/) and the passwords of files, which only the person who saved them can open in the app.
- **Backups** are encrypted before they touch the disk.
- **Every change is logged,** in a log the database refuses to change. It holds no amounts. Old and new values are kept next to it, and go when their space is deleted. See [History](../../together/history/).
- **Other websites are kept out.** The app takes changes only from its own pages, at the address you opened it at, or only at `APP_URL` if you set it.
- **Everyone reaches only their own.** Tests take the place of a stranger, of an admin and of a family member who may only look, and put the numbers of someone else into every address and every request there is.
- **No tracking.** By itself, the app only downloads three public lists once a day: fund prices from AMFI, exchange rates from the European Central Bank, and its own newest versions from GitHub. It sends nothing about you, and an admin can [turn each one off](../../server/people-and-features/#features). It contacts other services only when you set up email, S3 or [AI for reading files](../../money/read-with-ai/), someone updates from their [broker](../../wealth/brokers/), or someone connects [their Gmail](../../money/bank-mail/) or turns on [notifications on their phone](../../phone/install-on-phone/). Notifications are encrypted, so the service that delivers them cannot read them.
- **In Docker,** the app does not run as root and cannot change its own files. You can [lock it down further](#lock-it-down-further).

## What you have to do

- [ ] Turn on **two-factor codes**, first of all for admins.
- [ ] Use [HTTPS](../../server/https/) as soon as anyone opens the app from another device.
- [ ] **Encrypt the disk** of the server. Amounts, names and descriptions are readable for whoever takes it.
- [ ] Turn on [backups](../../server/backups/), and keep a copy on another computer.
- [ ] Keep `APP_SECRET` and the backup key **away from the server**.
- [ ] [Update](../../server/update/) at least once a month.

## Lock it down further

Optional. This takes away every right the containers do not need, limits the memory of the app and of text recognition, and cuts it off from the internet. Save it as `docker-compose.override.yml` next to `docker-compose.yml`, and run `docker compose up -d`:

```yaml
services:
  richebutler-server:
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ['no-new-privileges:true']
    networks: [default, ml]
    # A flood of requests then ends the app, which starts again, and not the whole computer.
    mem_limit: 1g
    pids_limit: 200

  richebutler-machine-learning:
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ['no-new-privileges:true']
    mem_limit: 1500m
    networks: [ml]

  database:
    security_opt: ['no-new-privileges:true']

networks:
  ml:
    internal: true
```

## What to tell the people you invite

The app never shows an admin their private money. But whoever can read the database directly can see it. Cards, bank details and kept statements are encrypted there, but the person who runs the server also has the key.

## Reporting a problem

Please do not open a public issue for a security problem. The [security policy](https://github.com/Hemant-Agrawal/RicheButler/blob/master/SECURITY.md) says how to report it.
