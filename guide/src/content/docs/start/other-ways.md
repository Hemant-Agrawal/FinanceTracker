---
title: 'Other ways to install'
description: 'Choose who can open it, let an AI agent install it, or use Portainer, Docker Hub or your own Postgres.'
---

The [Install](../../start/install/) page is the shortest way. Everything here is optional.

## Choose who can open it

Everyone on your network can open the page, at any address that leads to your server.

**Only this computer:** in `docker-compose.yml`, change `7227:3000` to `127.0.0.1:7227:3000`.

**Another port:** change the first number, for example to `8080:3000`.

**Anywhere, with HTTPS:** follow [HTTPS and a domain](../../server/https/).

Then run `docker compose up -d` again.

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

In `docker-compose.yml`, remove the parts `database` and `depends_on`, and write the address of your server after `DB_HOSTNAME:`. Then fill in `DB_USERNAME`, `DB_PASSWORD` and `DB_DATABASE_NAME` in `.env`, and `DB_PORT` if it is not `5432`.

The app creates its tables itself. If the database allows the extensions `pg_trgm` and `btree_gin`, search is faster. Everything works without them. When the database is on another computer, encrypt the connection: set the whole address in `.env` instead, which wins over the `DB_` settings.

```ini
DATABASE_URL=postgres://user:password@host:5432/richebutler?sslmode=verify-full
```
