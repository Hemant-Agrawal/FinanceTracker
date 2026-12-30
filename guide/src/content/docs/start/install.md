---
title: 'Install'
description: 'Run RicheButler on your own server with two short files and one command.'
---

You need [Docker](https://docs.docker.com/engine/install/) with Compose 2.20 or newer, on a normal PC (amd64) or a 64-bit ARM computer such as a Raspberry Pi. Nothing has to be built.

Check your version with:

```bash
docker compose version
```

## By hand

Make a folder, such as `richebutler`, and put two files in it.

### 1. Create `docker-compose.yml`

Copy this into a file named `docker-compose.yml`, or [download it from GitHub](https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/docker-compose.yml). Nothing has to be changed.

```yaml
# Needs a file named .env next to it. Then run: docker compose up -d
# The names "financetracker" and "db" are from the app's first version. Keep them: they hold the data of existing installs.
name: financetracker

services:
  richebutler-server:
    container_name: richebutler_server
    image: ghcr.io/hemant-agrawal/richebutler:${APP_VERSION:-latest}
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - ${BIND_ADDRESS:-127.0.0.1}:${APP_PORT:-7227}:3000
    env_file: .env
    environment:
      APP_SECRET: ${APP_SECRET:?Fill in APP_SECRET in .env}
      DATABASE_URL: ${DATABASE_URL:-postgres://financetracker:${POSTGRES_PASSWORD}@db:5432/financetracker}
      ML_URL: ${ML_URL:-http://richebutler-machine-learning:3003}
    extra_hosts:
      - host.docker.internal:host-gateway
    volumes:
      - ${BACKUP_FOLDER:-backups}:/backups

  richebutler-machine-learning:
    container_name: richebutler_machine_learning
    image: ghcr.io/hemant-agrawal/richebutler-ml:${APP_VERSION:-latest}
    restart: unless-stopped
    profiles: [ml]

  db:
    container_name: richebutler_database
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: financetracker
      POSTGRES_DB: financetracker
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Fill in POSTGRES_PASSWORD in .env}
    volumes:
      - database:/var/lib/postgresql
    healthcheck:
      test: pg_isready -U financetracker
      interval: 5s
      retries: 20

volumes:
  database:
  backups:
```

### 2. Create `.env`

Copy this into a file named `.env` in the same folder, or [download it from GitHub](https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/example.env) and rename it to `.env`.

```ini
# The address you type in the browser. For other devices at home, use the server's address, such as
# http://192.168.1.50:7227, and set BIND_ADDRESS to 0.0.0.0
APP_URL=http://localhost:7227
BIND_ADDRESS=127.0.0.1

# Two secrets. Run this once for each: openssl rand -hex 32
# Keep a copy of APP_SECRET. Saved cards cannot be read without it.
APP_SECRET=
POSTGRES_PASSWORD=

# Reads text in scans and photos, on this server. Needs 1 GB of memory. Remove ml to turn it off.
COMPOSE_PROFILES=ml

# That is all. Every other setting is optional: https://hemant-agrawal.github.io/RicheButler/docs/server/settings/
```

Fill in the two secrets. Run this twice, and use one result for each:

```bash
openssl rand -hex 32
```

### 3. Start it

```bash
docker compose up -d
```

Open <http://localhost:7227> and create your login. The first person to do this runs the server. Then go on with [First steps](../../start/first-steps/).

Everything is on, and all data stays on this computer.

:::danger[Save your .env file]
Keep a copy away from the server, for example in a password manager. Saved cards and bank details cannot be read again without its `APP_SECRET`, not even from a backup.
:::

## Open it from other devices

At first, only the computer it runs on can open it. Create your login before you change that. Then set these in `.env`, and run `docker compose up -d` again:

| Who opens it      | `APP_URL`                                        | `BIND_ADDRESS` | `TRUST_PROXY` |
| ----------------- | ------------------------------------------------ | -------------- | ------------- |
| Your home network | the server's address, `http://192.168.1.50:7227` | `0.0.0.0`      | leave out     |
| Anywhere, HTTPS   | your domain, `https://money.example.com`         | `127.0.0.1`    | `1`           |

If the server has no screen, set this before the first start, and create your login right after it.

:::caution
`APP_URL` must be exactly what people type in the browser, with the port. Otherwise nobody can sign in.
:::

On a home network without HTTPS, passwords and card details travel unencrypted. For real data, better [set up HTTPS](../../server/https/).

## Turn something off

Every feature is on. An admin turns them off [in the app](../../server/people-and-features/#features), or you do it for the whole server with a line such as `FEATURE_REWARDS=0` in `.env`. All names, and every other setting, are under [Settings](../../server/settings/).

## With an AI agent

Give this to an agent that can run commands on your server, such as Claude Code. It asks a few questions, then sets everything up.

```text
Download https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install-with-ai.md with curl -L, and follow it to install RicheButler for me.
```

It asks before it installs software or changes your network, and it does not show your secrets in the chat.

## With Portainer

Paste `docker-compose.yml` into a new stack, and change `env_file: .env` to `env_file: stack.env`. Paste the content of `.env` under **Environment variables**, in the advanced mode.

## From Docker Hub

The compose file downloads the images from GitHub. The same ones are on Docker Hub, from version 0.3.0. To use those, change the names after `image:` in your compose file:

| On GitHub                               | On Docker Hub                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| `ghcr.io/hemant-agrawal/richebutler`    | [`masterhemant/richebutler`](https://hub.docker.com/r/masterhemant/richebutler)       |
| `ghcr.io/hemant-agrawal/richebutler-ml` | [`masterhemant/richebutler-ml`](https://hub.docker.com/r/masterhemant/richebutler-ml) |

Keep what stands after the name, such as `:latest`. The second image reads text in scans.

## Use your own Postgres

Remove the parts `db` and `depends_on` from `docker-compose.yml`. In `.env`, set this instead of `POSTGRES_PASSWORD`:

```ini
DATABASE_URL=postgres://user:password@host:5432/financetracker
```

The app creates its tables itself. If the database allows the extensions `pg_trgm` and `btree_gin`, search is faster. Everything works without them. When the database is on another computer, add `?sslmode=verify-full` to encrypt the connection.
