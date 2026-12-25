# FinanceTracker

A self-hosted money manager for India. Keep spending, savings and investments in one place on your own server, share a space with family, and keep your private money private.

> **Early version.** Accounts, transactions, logins and family spaces work. Investments, bill reminders, backups and the AI connection are planned and not built yet. See [docs/PLAN.md](docs/PLAN.md).

## Run it on your server

You need Docker with Compose 2.20 or newer.

1. Copy the settings file and fill it in. It explains each setting.

   ```bash
   cp .env.example .env
   ```

2. Start the app. The first start builds it and creates the database tables.

   ```bash
   docker compose up -d --build
   ```

3. Find the setup code in the log.

   ```bash
   docker compose logs app
   ```

4. Open your `APP_URL`, enter the code, and create your admin login.

To use your own Postgres instead of the bundled one, set `DATABASE_URL` in `.env` as described there.

### Before you share it

- **Use HTTPS.** Put a reverse proxy such as Caddy in front, set `APP_URL` to the `https://` address, and set `TRUST_PROXY=1`.
- **Back up the database yourself.** Automatic backups are not built yet. With the bundled database:

  ```bash
  docker compose exec -T db pg_dump -U financetracker -Fc financetracker > financetracker.dump
  ```

- **Tell the people you invite:** the app never shows an admin their private money, but anyone who can read the database directly can see it.

### Locked out?

This prints a link for setting a new password:

```bash
docker compose exec app node apps/server/dist/cli.js reset-password you@example.com
```

## Develop

You need Node.js 24. A local Postgres is included, so there is nothing else to install.

```bash
npm install
```

```bash
npm run dev
```

The app opens at http://localhost:5180. To fill it with made-up people and money, run this in a second terminal. Their logins are in `apps/server/dev/settings.ts`.

```bash
npm run dev:seed
```

| Folder              | What is in it                                             |
| ------------------- | --------------------------------------------------------- |
| `apps/web`          | React app                                                 |
| `apps/server`       | NestJS server. Business rules are in `src/core`           |
| `packages/contract` | Types shared by both                                      |
| `src`               | The old prototype, kept until the new app has replaced it |

Before sending a change, run `npm run lint`, `npm run format` and `npm run test`.

## License

[AGPL-3.0](LICENSE)
