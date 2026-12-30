---
title: 'Other ways to install'
description: 'Choose who can open it, let an AI agent install it, or use Portainer, Docker Hub or your own Postgres.'
---

The [Install](../../start/install/) page is the shortest way. Everything here is optional.

## Choose who can open it

Everyone on your network can open the page, at any address that leads to your server. To change that, add these to `.env` and run `docker compose up -d` again:

| Who opens it         | Add to `.env`                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| Only this computer   | `BIND_ADDRESS=127.0.0.1`                                                                          |
| Anywhere, with HTTPS | `APP_URL=https://money.example.com`, `TRUST_PROXY=1`, and more under [HTTPS](../../server/https/) |

Do not open the port to the internet without HTTPS. If strangers could reach the page before you, [have your login created at the first start](../../server/settings/#first-admin).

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
