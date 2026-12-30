---
title: 'Install'
description: 'Run RicheButler on your own computer or server with one command, or in three steps by hand.'
---

You need [Docker](https://docs.docker.com/engine/install/) and about 2 GB of free memory, on a normal PC or a 64-bit Raspberry Pi.

## With one command

Open a terminal in the folder where it should live, and run:

```bash
curl -fsSL https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install.sh | sh
```

It makes a folder `richebutler` with two small files, creates the secrets, and starts the app. It is safe to run again: files that exist are never changed. You can [read it first](https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install.sh). On Windows, run it inside WSL.

Then go on with [Try it](#try-it).

## By hand, in three steps

The same, if you like to do it yourself.

### Step 1: Get two files

Make a folder:

```bash
mkdir richebutler && cd richebutler
```

Put these two files in it, by copying them or downloading them from GitHub.

**`docker-compose.yml`** ([download](https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/docker-compose.yml)). Nothing has to be changed.

<details>
<summary>Show the file to copy</summary>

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
      - ${BIND_ADDRESS:-0.0.0.0}:${APP_PORT:-7227}:3000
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

</details>

**`.env`** ([download](https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/example.env), then rename it to `.env`)

```ini
# Protects logins and saved cards. Create one with: openssl rand -hex 32
APP_SECRET=

# The database cannot be reached from outside. To use another password, change it before the first start
POSTGRES_PASSWORD=postgres

# Reads text in scans and photos. Needs 1 GB of memory. Remove ml to turn it off
COMPOSE_PROFILES=ml

# More settings, all optional: https://hemant-agrawal.github.io/RicheButler/docs/server/settings/
```

### Step 2: Fill in the secret

Run this, and put the result after `APP_SECRET=` in `.env`:

```bash
openssl rand -hex 32
```

### Step 3: Start it

In that folder, run:

```bash
docker compose up -d
```

## Try it

Open <http://localhost:7227>, or `http://` + the address of your server + `:7227` from another device, such as `http://192.168.1.50:7227`.

Create your login right away. The first person to do this is the admin, and everyone on your network can open the page.

Keep a copy of the file `.env` in your password manager. Saved cards cannot be read again without its `APP_SECRET`, not even from a backup.

That is all. Every feature is on, and all data stays on your computer.

## Everyday commands

Run them in the folder `richebutler`.

| To do this                     | Run this                                           |
| ------------------------------ | -------------------------------------------------- |
| Stop it                        | `docker compose down`                              |
| Start it again                 | `docker compose up -d`                             |
| [Update](../../server/update/) | `docker compose pull && docker compose up -d`      |
| See what is wrong              | `docker compose logs richebutler-server --tail 50` |

Never add `-v` to the first one. It deletes your data.

## Where to go from here

- [First steps](../../start/first-steps/): add an account, a statement and backups
- [Set up HTTPS](../../server/https/), before you use it with real data. Until then, passwords travel unencrypted in your network
- [Turn features off, or change other settings](../../server/settings/)
- [Other ways to install](../../start/other-ways/): with an AI agent, Portainer, Docker Hub or your own Postgres
- [It does not start](../../server/troubleshooting/)
