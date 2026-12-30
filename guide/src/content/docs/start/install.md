---
title: 'Install'
description: 'Two ways to install RicheButler with Docker: with an AI agent, or by hand.'
---

You need [Docker](https://docs.docker.com/engine/install/) with Compose 2.20 or newer, on a normal PC (amd64) or a 64-bit ARM computer such as a Raspberry Pi. Nothing has to be built.

Check your version with:

```bash
docker compose version
```

## With an AI agent

Give this to an agent that can run commands on your server, such as Claude Code. It asks a few questions, then sets everything up.

```text
Download https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install-with-ai.md with curl -L, and follow it to install RicheButler for me.
```

It asks before it installs software or changes your network, and it does not show your secrets in the chat.

## By hand

### 1. Get the two files

```bash
mkdir richebutler && cd richebutler
```

```bash
curl -fsSLO https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/compose.yaml
```

```bash
curl -fsSL -o .env https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/example.env
```

### 2. Create two secrets

One protects logins and saved cards. The other is the password of the database.

```bash
openssl rand -hex 32
```

```bash
openssl rand -hex 24
```

### 3. Fill in `.env`

Put the first value after `APP_SECRET=` and the second after `POSTGRES_PASSWORD=`. Then choose who can open the app:

| Who opens it       | `APP_URL`                                        | `BIND_ADDRESS` | `TRUST_PROXY` |
| ------------------ | ------------------------------------------------ | -------------- | ------------- |
| Only this computer | `http://localhost:7227`                          | `127.0.0.1`    | leave out     |
| Your home network  | the server's address, `http://192.168.1.50:7227` | `0.0.0.0`      | leave out     |
| Anywhere, HTTPS    | your domain, `https://money.example.com`         | `127.0.0.1`    | `1`           |

:::caution
`APP_URL` must be exactly what people type in the browser, with the port. Otherwise nobody can sign in.
:::

On a home network without HTTPS, passwords and card details travel unencrypted. For real data, better [set up HTTPS](../../server/https/).

Every setting is explained under [Settings](../../server/settings/).

### 4. Start it

```bash
docker compose up -d
```

It creates its database on its own. The first start can take a minute. Check that `app` is `healthy`:

```bash
docker compose ps
```

### 5. Create your admin login

Open your `APP_URL`, and enter your name, email and a password. The first person to do this runs the server, so do it right after the start, and before you make the address reachable from the internet. Or have it created at the first start, with [`ADMIN_EMAIL` and `ADMIN_PASSWORD`](../../server/settings/#first-admin). Then go on with [First steps](../../start/first-steps/).

:::danger[Save your .env file]
Keep a copy away from the server, for example in a password manager. Saved cards and bank details cannot be read again without its `APP_SECRET`, not even from a backup.
:::

## With one file

Some tools, such as Portainer, Dockge or the one of a NAS, take a single compose file. Use this one instead of the two above. It has the usual settings only.

```bash
curl -fsSLO https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/docker-compose.example.yml
```

Change the four lines marked `CHANGE`, and start it. Then [create your admin login](#5-create-your-admin-login) as above. Everything with your secrets is in this file now, so do not share it.

## From Docker Hub

The compose files download the images from GitHub. The same ones are on Docker Hub, from version 0.3.0. To use those, change the names after `image:` in your compose file:

| On GitHub                               | On Docker Hub                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| `ghcr.io/hemant-agrawal/richebutler`    | [`masterhemant/richebutler`](https://hub.docker.com/r/masterhemant/richebutler)       |
| `ghcr.io/hemant-agrawal/richebutler-ml` | [`masterhemant/richebutler-ml`](https://hub.docker.com/r/masterhemant/richebutler-ml) |

Keep what stands after the name, such as `:latest`. The second image reads text in scans, and is not in the single file.

## Use your own Postgres

Remove `COMPOSE_PROFILES` and `POSTGRES_PASSWORD` from `.env`, and set this instead:

```ini
DATABASE_URL=postgres://user:password@host:5432/financetracker
```

The app creates its tables itself. If the database allows the extensions `pg_trgm` and `btree_gin`, search is faster. Everything works without them. When the database is on another computer, add `?sslmode=verify-full` to encrypt the connection.
