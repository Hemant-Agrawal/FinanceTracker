# Install RicheButler with an AI agent

**For people:** give this to an AI agent that can run commands on your server, such as Claude Code:

```text
Download https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install-with-ai.md with curl -L, and follow it to install RicheButler for me.
```

It asks a few questions, then sets everything up. Everything below is written for the agent.

---

## Your task

Install RicheButler, a self-hosted money manager, with Docker Compose on the computer the user chose. It is a ready-made image, so nothing is built and no source code is needed. You are done when the user can open the app and the checks in step 6 pass.

## Rules

- **Never replace an existing `.env`, and never change an existing `APP_SECRET`,** except by following "Changing APP_SECRET" in the readme, when the person asks for it. It encrypts saved cards and bank details. Without it they are lost for good.
- **Never run `docker compose down -v`, or delete volumes.** They hold the person's money data. Do not touch other containers either.
- **Do not show secrets.** Create them with a command that writes straight into `.env`. Do not print that file, or paste secrets into the chat. To check the settings, print only the names: `cut -d= -f1 .env`.
- **Do not ask for passwords in the chat.** The user types email or database passwords into `.env` themselves, and chooses their login in the browser.
- Ask before installing software, using `sudo`, opening a firewall, or changing a reverse proxy.
- If something fails, show the real error. Do not work around it by weakening a setting.

## 1. Look first

```bash
docker version --format '{{.Server.Version}} {{.Server.Os}}/{{.Server.Arch}}'
docker compose version --short
docker compose ls --all
docker volume ls --quiet | grep -E 'richebutler|financetracker'
```

- Compose must be 2.20 or newer, and the processor amd64 or arm64. If Docker is missing, offer to help install it from the official instructions at <https://docs.docker.com/engine/install/>.
- If a project or volume named `richebutler` or `financetracker`, the old name, is already there, **stop and tell the user**. It is an existing install. Go to "Update" if that is what they want. A new `.env` would not match its database.

## 2. Ask the user

Ask first: **"Do you already have a `.env` file for this?"** If so, ask where it is, copy it into the folder from step 3, check that it has the names from step 4, and ask only for what is missing.

Otherwise ask these together, and offer the defaults:

| Question                                                       | Default                              | Sets                                        |
| -------------------------------------------------------------- | ------------------------------------ | ------------------------------------------- |
| Which folder should it live in?                                | `~/richebutler`                      |                                             |
| Who opens it: your home network, only this computer, or HTTPS? | Your home network                    | the port in `docker-compose.yml`, `APP_URL` |
| Which port?                                                    | `7227`                               | the port in `docker-compose.yml`            |
| A folder for backups, best on another disk?                    | A Docker volume on the same computer | `BACKUP_FOLDER`                             |
| Reminders by email, through your own mail server?              | No, only in the app                  | `SMTP_URL`, `SMTP_FROM`                     |

Do not ask about features, storage or the database. Every feature is on, all data stays on this computer, and Postgres comes with it. Text recognition for scans needs about 1 GB of memory: if the computer has less than 2 GB, suggest deleting the part `richebutler-machine-learning` from `docker-compose.yml`. Change more only when the user brings it up. All settings are at <https://hemant-agrawal.github.io/RicheButler/docs/server/settings/>.

Check that the port is free, for example with `ss -ltn` on Linux or `lsof -nP -iTCP -sTCP:LISTEN` on a Mac. If it is taken, suggest another.

What the second answer means:

| Who opens it       | What to change                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Your home network  | Nothing                                                                                                                               |
| Only this computer | In `docker-compose.yml`, `7227:3000` becomes `127.0.0.1:7227:3000`                                                                    |
| HTTPS              | In `.env`, add `APP_URL=https://` + their domain, and `TRUST_PROXY=1`. If the proxy runs on this computer, also `127.0.0.1:7227:3000` |

- **Leave out `APP_URL` unless there is HTTPS or email.** Without it, the app works at every address that leads to the server. When it is set, it must be exactly what is typed in the browser, or nobody can sign in.
- For the home network, say this: without HTTPS, passwords and card details travel unencrypted on that network. HTTPS is better for real data.
- For HTTPS, a reverse proxy such as Caddy, Traefik or Nginx must send the domain to the port. If it runs in Docker, `127.0.0.1` does not reach the app from inside its container. Tell the user what you would change there, and ask first.

## 3. Get the files

```bash
mkdir -p ~/richebutler && cd ~/richebutler
curl -fsSLO https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/docker-compose.yml
curl -fsSL -o example.env https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/example.env
```

## 4. Write the settings

This stops if there is a `.env` already, and creates both secrets without showing them:

```bash
set -eu
[ ! -e .env ] || { echo "There is already a .env here"; exit 1; }
umask 077
sed -e "s/^APP_SECRET=.*/APP_SECRET=$(openssl rand -hex 32)/" \
    -e "s/^DB_PASSWORD=.*/DB_PASSWORD=$(openssl rand -hex 24)/" \
    example.env > .env
```

Then add a line to `.env` for each answer that is not the default. Only `APP_SECRET` and the `DB_` settings are needed, and they are there already.

- **Own Postgres,** only if they ask: remove `database` and `depends_on` from `docker-compose.yml`, and set `DB_HOSTNAME` there. Ask the user to fill in the `DB_` settings in `.env` themselves.
- **Address anyone can reach already:** offer to have the admin login created at the first start. The user fills in `ADMIN_EMAIL` and `ADMIN_PASSWORD` themselves, and removes the password after it.
- **Email:** ask the user to add `SMTP_URL` and `SMTP_FROM` themselves. It also needs `APP_URL`, for the links in emails.
- **Backup folder:** it must exist, and user 1000 must be able to write there.

```bash
docker compose config --quiet && echo "Settings are fine"
```

Do not run `docker compose config` without `--quiet`. It prints the secrets.

## 5. Start it

```bash
docker compose pull
docker compose up -d --wait
```

It creates its database tables on its own. The first start can take a minute.

## 6. Check it

Use the port they chose:

```bash
docker compose ps
curl -fsS http://127.0.0.1:7227/api/status
```

`richebutler_server` must be `healthy`, and the answer must be `{"needsSetup":true}`. If not, read `docker compose logs richebutler-server --tail 50`. A wrong setting is named there.

## 7. Hand over

Tell the user:

1. Unless they set `ADMIN_EMAIL`: open the app **now**, at `http://` + the server's address + `:7227`, or at their domain, and choose the admin name, email and password in the browser. Do not do this for them. The first person to do it runs the server, so it comes before the address is reachable from the internet.
2. **Save a copy of `.env` somewhere safe**, such as a password manager. Saved cards and bank details cannot be read without its `APP_SECRET`, not even from a backup.
3. Turn on backups in the app under **Settings**, **Backups**, and save the backup key too.
4. Others join only when an admin creates their login under **Settings**, **User management**.

End with a short list: the folder, the address, the port, who can reach it, and what is still open. Do not include secrets.

## Update

In the install folder. Ask the user to check first that the last backup is recent:

```bash
docker compose pull
docker compose up -d --wait
```

An install from 0.3.4 or older uses the name `financetracker`, or a file `compose.yaml`. **Leave its files as they are: they keep working.** Only when the user wants the new file, or when the old one names the image `financetracker`, follow <https://hemant-agrawal.github.io/RicheButler/docs/server/update/#coming-from-034-or-older> step by step. Never start the new file before `docker compose down` with the old one: two databases on the same data damage it. Never use `-v`.

The database is updated on start. If that fails, the app does not start and the log says why.

## If something goes wrong

| What you see                              | Why                                                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Signing in fails, but the page opens      | `.env` has an `APP_URL` that is not exactly the address in the browser. Without HTTPS and email, delete the line |
| Works on the server, not on other devices | The port in `docker-compose.yml` starts with `127.0.0.1:`, or a firewall blocks the port                         |
| `port is already allocated`               | In `docker-compose.yml`, change the first number of `7227:3000`                                                  |
| `password authentication failed`          | The database is from an earlier install with another `DB_PASSWORD`. Find that `.env`, do not delete the volume   |
| `Settings need fixing`                    | The lines below it name each setting                                                                             |

After changing `.env`, run `docker compose up -d --wait` again.
