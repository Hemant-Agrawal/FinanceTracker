# RicheButler

A self-hosted money manager for India. Keep spending, savings and investments in one place on your own server, share a space with family, and keep your private money private. Until version 0.1.0 it was called FinanceTracker.

> **Early version.** Accounts, transactions, statement import from CSV, Excel and PDF, bills, budgets, SIP reminders, logins, family spaces and backups work. AI assistants such as Claude can be connected. Categories, spending reports, data export and accounts in other currencies work too. Mutual funds can be imported from a CAS, which has not been tried with many real statements yet. Stocks and ETFs can be imported from a broker's file, and everything in demat from the CAS of NSDL or CDSL. Deposits, PPF, EPF, real estate, gold, loans and more are entered by hand, and add up to your net worth. A calendar shows what is coming and whether it is enough. Payments can come in from your bank's text messages, which has only been tried with made-up messages yet. See [docs/PLAN.md](docs/PLAN.md).

**[Documentation](https://hemant-agrawal.github.io/RicheButler/docs/)** · [Website](https://hemant-agrawal.github.io/RicheButler/) · [Releases](https://github.com/Hemant-Agrawal/RicheButler/releases)

![The Home page, with made-up amounts](guide/src/assets/today.webp)

## What it does

- **Everyday money:** [statements](https://hemant-agrawal.github.io/RicheButler/docs/money/import-statements/) from CSV, Excel, PDF and [scans](https://hemant-agrawal.github.io/RicheButler/docs/money/read-scans/), receipts, [bank messages](https://hemant-agrawal.github.io/RicheButler/docs/money/bank-messages/), [bank mail from Gmail](https://hemant-agrawal.github.io/RicheButler/docs/money/bank-mail/), [Wallet by BudgetBakers](https://hemant-agrawal.github.io/RicheButler/docs/money/import-wallet/), rules, refunds and [reports](https://hemant-agrawal.github.io/RicheButler/docs/money/reports/)
- **Planning:** [bills and SIPs](https://hemant-agrawal.github.io/RicheButler/docs/plan/bills-and-sips/), [budgets](https://hemant-agrawal.github.io/RicheButler/docs/plan/budgets/), [goals](https://hemant-agrawal.github.io/RicheButler/docs/plan/goals/), and a [calendar](https://hemant-agrawal.github.io/RicheButler/docs/plan/calendar/) that shows whether there will be enough, also for a purchase you think about
- **Everything you own:** [mutual funds](https://hemant-agrawal.github.io/RicheButler/docs/wealth/mutual-funds/), [stocks](https://hemant-agrawal.github.io/RicheButler/docs/wealth/stocks/), [demat](https://hemant-agrawal.github.io/RicheButler/docs/wealth/demat/), FD, PPF, EPF, NPS, gold, property and loans as one [net worth](https://hemant-agrawal.github.io/RicheButler/docs/wealth/net-worth/), and what [paying a loan early](https://hemant-agrawal.github.io/RicheButler/docs/wealth/loans/) saves
- **Bank check:** [finds](https://hemant-agrawal.github.io/RicheButler/docs/money/bank-check/) bank fees, double payments, dearer subscriptions and missing interest
- **Cards:** [encrypted card and bank details](https://hemant-agrawal.github.io/RicheButler/docs/cards/card-details/), and [which card gives the most back](https://hemant-agrawal.github.io/RicheButler/docs/cards/card-rewards/)
- **Together:** [family spaces](https://hemant-agrawal.github.io/RicheButler/docs/together/family-spaces/), and [splitting](https://hemant-agrawal.github.io/RicheButler/docs/together/splitting/) with friends who need no login, and a [family handover](https://hemant-agrawal.github.io/RicheButler/docs/together/handover/) for when something happens to you. The [history](https://hemant-agrawal.github.io/RicheButler/docs/together/history/) shows who changed what, and how it was before
- **AI assistants:** [connect Claude](https://hemant-agrawal.github.io/RicheButler/docs/assistants/connect/), with limits you choose

The app never moves money, does not log in to your bank, and does not track you.

## Run it on your server

You need Docker with Compose 2.20 or newer, on a normal PC or a 64-bit ARM computer such as a Raspberry Pi. Nothing has to be built.

**With one command:** it makes a folder `richebutler`, creates the secrets and starts the app. [Read it first](install.sh), if you like.

```bash
curl -fsSL https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install.sh | sh
```

**By hand:**

1. Put [docker-compose.yml](docker-compose.yml) in a new folder. Copy its content, or download it. Nothing has to be changed.
2. Put the content of [.env.example](.env.example) next to it, in a file named `.env`. Put the result of `openssl rand -hex 32` after `APP_SECRET=`.
3. Start it:

   ```bash
   docker compose up -d
   ```

Then open http://localhost:7227, or port 7227 of your server from another device, and create your login right away: the first person is the admin. All data stays on your server, and every feature is on. The [settings](https://hemant-agrawal.github.io/RicheButler/docs/server/settings/) say how to turn things off.

**With an AI agent:** or give this to one that can run commands on your server, such as Claude Code. It asks a few questions, then does the same.

```text
Download https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install-with-ai.md with curl -L, and follow it to install RicheButler for me.
```

The images are on GitHub as `ghcr.io/hemant-agrawal/richebutler`, and the same ones are on Docker Hub as [`masterhemant/richebutler`](https://hub.docker.com/r/masterhemant/richebutler).

Then read:

- [First steps](https://hemant-agrawal.github.io/RicheButler/docs/start/first-steps/)
- [HTTPS and a domain](https://hemant-agrawal.github.io/RicheButler/docs/server/https/), before you use it with real data
- [Backups](https://hemant-agrawal.github.io/RicheButler/docs/server/backups/) and [Restore](https://hemant-agrawal.github.io/RicheButler/docs/server/restore/)
- [Update](https://hemant-agrawal.github.io/RicheButler/docs/server/update/), also when coming from 0.3.4 or older
- [Troubleshooting](https://hemant-agrawal.github.io/RicheButler/docs/server/troubleshooting/)

### Changing APP_SECRET

Never just replace it: saved cards could then not be read. Follow [Change APP_SECRET](https://hemant-agrawal.github.io/RicheButler/docs/server/change-secret/). It also says what to do when the app does not start because of it, or when the old one is lost.

## Is it ready for more than a family?

[docs/PRODUCTION-CHECKLIST.md](docs/PRODUCTION-CHECKLIST.md) says what is done for security, reliability, speed and scale, and what is still open.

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

To run your own copy of the code in Docker instead of the published image, build it under the same name first:

```bash
docker build -t ghcr.io/hemant-agrawal/richebutler:latest . && docker compose up -d
```

The landing page is in `site`, and the documentation is in `guide`, as Markdown files. GitHub publishes both when `develop` changes. To see the documentation while you write:

```bash
npm install --prefix guide && npm run dev --prefix guide
```

To publish a version, change `version` in `package.json` and `apps/server/package.json` on `develop`, and open a pull request to `master`. After it is merged, push a tag such as `v0.2.0` from there. GitHub tests it, publishes the image, and makes a release with the install files. It refuses to when a library or the image has a known serious vulnerability with a fix. To check an image yourself, run `.github/scan-image.sh` with its name.

The release also copies the images to Docker Hub. For that, this repository has the variable `DOCKERHUB_USERNAME` and the secret `DOCKERHUB_TOKEN`, an access token with the right to read and write. A fork without them skips it. To copy a version that is already out, run the workflow **Docker Hub** by hand.

| Folder              | What is in it                                   |
| ------------------- | ----------------------------------------------- |
| `apps/web`          | React app                                       |
| `apps/server`       | NestJS server. Business rules are in `src/core` |
| `apps/mobile`       | App for Android and iOS, in Flutter             |
| `packages/contract` | Types shared by server and web                  |
| `machine-learning`  | Text recognition for scans, in Python           |
| `site`              | Landing page. Plain HTML and CSS                |
| `guide`             | Documentation. Markdown, built with Starlight   |

Changes, reports and ideas are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and [SECURITY.md](SECURITY.md) for security problems. **Never post real statements, numbers or names.**

## License

[AGPL-3.0](LICENSE)
