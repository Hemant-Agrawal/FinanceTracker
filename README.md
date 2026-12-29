# RicheButler

A self-hosted money manager for India. Keep spending, savings and investments in one place on your own server, share a space with family, and keep your private money private. Until version 0.1.0 it was called FinanceTracker.

> **Early version.** Accounts, transactions, statement import from CSV, Excel and PDF, bills, budgets, SIP reminders, logins, family spaces and backups work. AI assistants such as Claude can be connected. Categories, spending reports, data export and accounts in other currencies work too. Mutual funds can be imported from a CAS, which has not been tried with many real statements yet. Stocks and ETFs can be imported from a broker's file, and everything in demat from the CAS of NSDL or CDSL. Deposits, PPF, EPF, real estate, gold, loans and more are entered by hand, and add up to your net worth. A calendar shows what is coming and whether it is enough. Payments can come in from your bank's text messages, which has only been tried with made-up messages yet. See [docs/PLAN.md](docs/PLAN.md).

Everything below is easier to read on the [documentation page](https://hemant-agrawal.github.io/RicheButler/docs.html).

## Run it on your server

You need Docker with Compose 2.20 or newer, on a normal PC or an ARM computer such as a Raspberry Pi with a 64-bit system. Nothing has to be built.

**With an AI agent:** give this to one that can run commands on your server, such as Claude Code. It asks a few questions, then sets everything up.

```text
Download https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install-with-ai.md with curl -L, and follow it to install RicheButler for me.
```

**By hand:**

1. Get the two files.

   ```bash
   mkdir richebutler && cd richebutler
   ```

   ```bash
   curl -fsSLO https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/compose.yaml
   ```

   ```bash
   curl -fsSL -o .env https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/example.env
   ```

2. Fill in `.env`. It explains each setting. To open the app from other devices, set `APP_URL` to your server's address and `BIND_ADDRESS=0.0.0.0`. The port is 7227, and `APP_PORT` changes it.

3. Start the app. It creates the database tables on its own.

   ```bash
   docker compose up -d
   ```

4. Find the setup code in the log.

   ```bash
   docker compose logs app
   ```

5. Open your `APP_URL`, enter the code, and create your admin login.

To use your own Postgres instead of the bundled one, set `DATABASE_URL` in `.env` as described there.

## Look after your server

### Update

```bash
docker compose pull && docker compose up -d
```

Do this at least once a month, also when there is no new version of the app: it brings security fixes for Postgres too. Make a backup first.

To stay on one version, set `APP_VERSION` in `.env`.

**Coming from 0.1.0, when it was called FinanceTracker?** Its `compose.yaml` still looks for new versions under the old name and finds none. After making a backup, replace that file once with the one from [the newest release](https://github.com/Hemant-Agrawal/RicheButler/releases/latest), in the same folder, and keep your `.env`. Your data stays where it is.

### Before you share it

- **Turn on two-factor codes** under Settings, first of all for admins. Logging in then also needs a code from your phone.
- **Use HTTPS.** Put a reverse proxy such as Caddy in front, set `APP_URL` to the `https://` address, and set `TRUST_PROXY=1`.
- **Turn on backups**, as described below.
- **Tell the people you invite:** the app never shows an admin their private money, but anyone who can read the database directly can see it. Cards and bank details are encrypted there, but whoever runs the server also has the key.

### Running the server

Admins have a **Server admin** page:

- **People:** create a login with a first password, or send an invite link. Nobody can sign up alone. Also block, make someone an admin, create a password reset link, or cancel a link that was not used yet. It never shows anyone's money.
- **Features:** turn parts of the app on or off for everyone. Unfinished parts start off.
- **Server:** backups, a test email, background work and version.

### Backups

As an admin, open **Server admin**, then the **Server** tab, and choose **Create backup key**. Save the key away from the server, for example in a password manager. **Without it, no one can open your backups.**

After that, the app saves everything once a day in an encrypted file, and keeps the last 7 days and 4 weeks. Admins see a warning in the app when something is wrong, and get an email if you set `SMTP_URL`. A server that is switched off cannot warn you, so look in now and then.

By default backups stay on the same server. Set the S3 settings or `BACKUP_FOLDER` in `.env` to keep a copy elsewhere.

**Save your `.env` file too.** It is not part of the backup. Saved cards and bank details are encrypted with its `APP_SECRET`. **Without the same `APP_SECRET`, they cannot be read again**, not even from a backup.

To see your backups, and to check that one opens with your key:

```bash
docker compose run --rm app node apps/server/dist/cli.js backups
```

```bash
docker compose run --rm app node apps/server/dist/cli.js check-backup latest
```

### Restore

Stop the app, then restore the newest backup, or put a name from the list instead of `latest`. It asks for your key, and asks again before replacing existing data. If anything fails, your current data stays as it was.

```bash
docker compose stop app
```

```bash
docker compose run --rm app node apps/server/dist/cli.js restore latest
```

```bash
docker compose start app
```

On a new server, first set up `.env`, and with S3 the same storage settings. Then run the restore command and `docker compose up -d`.

The files are standard [age](https://age-encryption.org) encryption around compressed SQL, so they can also be opened without this app:

```bash
age -d -i key.txt financetracker-2026-12-25T023000Z.sql.gz.age | gunzip
```

### Changing APP_SECRET

Do this when someone else may have seen it, for example because `.env` was shared by mistake. Saved cards, bank details and two-factor codes are then encrypted again with a new one. Everything else stays as it is.

1. Make a backup under **Server admin**, then stop the app:

   ```bash
   docker compose stop app
   ```

2. In `.env`, rename `APP_SECRET` to `APP_SECRET_OLD`. Add a new line `APP_SECRET=` with a new value from this command:

   ```bash
   openssl rand -hex 32
   ```

3. Move the data. It changes everything or nothing, and can be run again:

   ```bash
   docker compose run --rm app node apps/server/dist/cli.js change-secret
   ```

4. Start the app. Everyone needs to log in again:

   ```bash
   docker compose up -d
   ```

5. Make a new backup, remove `APP_SECRET_OLD` from `.env`, and save the new `.env` somewhere safe. Keep the old secret together with your older backups, because their cards still need it. If someone may have a copy of those backups and of your backup key, treat the cards in them as seen.

The app does not start with an `APP_SECRET` that does not fit its data, and the log says so. That also happens after restoring a backup that was made with another one: put that one in `.env` as `APP_SECRET_OLD`, and follow the steps from 3.

**Lost the old one?** This lets you start again. Saved cards and bank details then have to be entered again, and two-factor codes are turned off. It says what is lost and asks first:

```bash
docker compose run --rm app node apps/server/dist/cli.js lost-secret
```

### Locked out?

This prints a link for setting a new password:

```bash
docker compose exec app node apps/server/dist/cli.js reset-password you@example.com
```

This turns off two-factor codes for someone who lost both their phone and their backup codes. They still need their password:

```bash
docker compose exec app node apps/server/dist/cli.js two-factor-off you@example.com
```

## Use the app

### Importing statements

Download a **CSV, Excel or PDF** statement from your bank or card, then open Transactions and choose **Import**. You see every row before anything is saved. The file is opened in your browser, also when it has a password, and only its rows are sent to your server.

- Rows that came in before are recognised, so files may overlap.
- A row that looks like a transaction you already have is offered as the same one, not added twice.
- Categories are suggested from your rules and earlier choices. What the app was not sure about waits under **To check**.
- A whole import can be undone. The file itself is never stored.

If your bank offers several kinds, take CSV or Excel. A PDF is made for reading: the app finds its rows by date and amount and checks them against the printed balance. It names the days that do not fit. Scans and Excel files with a password do not work.

PDF statements were only tested with made-up files in the usual layouts. If yours is not read right, open an issue with **all names, numbers and amounts replaced**. To try it out, use the made-up [sample statement](apps/server/dev/sample-statement.csv).

### Mutual funds

Ask CAMS or KFintech for a **detailed** Consolidated Account Statement (CAS), starting before your first investment. Then open **Investments** and choose **Import CAS**.

- Your browser opens the PDF. The file, its password and your PAN are never sent to the server.
- Every line is checked against the printed unit balance. A fund that does not add up is not imported, and you see why.
- Importing a newer statement adds only what is new. The newest import can be undone.
- Summary statements and scans do not work. For NSDL and CDSL, see below.

Prices come from your statements. A server admin can turn on **Daily price updates** under Server admin, which downloads the public list from amfiindia.com once a day. Check AMFI's [terms of use](https://www.amfiindia.com/terms-of-use) first: they allow personal, non-commercial use.

### Stocks and ETFs

Download your equity tradebook or order history from your broker as CSV or Excel, from your first trade until today. Then open **Investments** and choose **Import trades**.

- Columns are recognised by name. You can correct them, so files from most brokers work.
- If a stock sold more than it had, add the split, bonus or earlier purchase that is missing, right there.
- Trades you already had are not added again. The newest import can be undone.
- There are no automatic share prices yet. The app uses your last trade until you choose **Update prices**.

To try it out, use the made-up [sample trades](apps/server/dev/sample-trades.csv). One of its stocks needs a split: 1 share became 5 on 15 January 2026.

### Everything in demat, from NSDL or CDSL

NSDL or CDSL emails a CAS every month with all your demat accounts and fund folios. Open **Net worth**, choose **Add asset or loan**, then **Everything in demat, and folios**.

- It shows how much you hold and what it is worth, but not what you paid. Import your trades, or the detailed CAS from CAMS, to see gains. They then take the place of the plain numbers.
- Each demat account goes into an investment account of its own. Next month's statement updates it.
- Where your trades say something else, nothing is changed, and you see the difference.
- Your browser opens the PDF. Your PAN, address and full account numbers are not sent to the server.

### Everything else you own, and what you owe

Open **Net worth** and choose **Add asset or loan** for an FD, RD, PPF, EPF, NPS, insurance, real estate, gold, a vehicle, crypto, a home loan and more. Enter what it is worth and, if you know it, what you put in.

- Update the value whenever you get a new statement. Transfers and SIPs into it count on their own until then.
- For **EPF** and **NPS**, a PDF of the passbook or transaction statement can fill in the value. Compare it before you save.
- You get a reminder a week before a deposit matures, and on the day.
- For a loan, enter what you still owe, and the EMI and interest to see about how long it takes. Record an extra payment as **Moved** from your bank to the loan.
- Choose **Mark as closed** when the money is back. It can record the transfer to your bank, and you can undo it.

### Payments from bank messages

Your bank sends a text message for each payment. Your phone can pass it on, and the payment is written down by itself.

1. Open **Settings**, then **Bank messages**, and choose **Add phone**.
2. Follow the steps shown for iPhone (Shortcuts) or Android (an automation app such as MacroDroid).
3. The first time, the app asks under **To check** which account the last digits belong to.

Your own server reads the message. Nothing is sent to anyone else, and the text is not stored. The phone has to reach your server, also away from home. Messages it does not understand are ignored, so compare with your bank now and then. If a real message is not recognised, open an issue with **all names, numbers and amounts replaced**.

### Rules

A rule such as "whatever says Kumar Stores goes into Groceries" sorts statements and bank messages. Tick **Always** while you check a payment, or open **Settings**, then **Rules**. A rule can also sort older transactions.

### What is coming

Add your bills, SIPs and expected income under **Bills and SIPs**. The **Calendar** then shows what your accounts will hold on each of the next 60 days, and warns when one would run short. It is an estimate.

### Refunds, several categories, and checking your balance

- **One payment, several categories:** choose "Divide over several categories" while adding it.
- **Money came back:** open the expense and choose that. It lowers what you spent, instead of looking like income.
- **Check against your bank:** open an account and enter the balance from a statement. When both agree, everything up to that day is locked against accidental changes.

### On your phone

Open the app in your phone's browser and add it to the home screen: in Safari through the share menu, in Chrome through its menu. To add money without a connection, turn that on under **Settings, On this device**. It needs an `https://` address, and keeps your account names, balances and categories on that phone.

### Budgets

Open **Budgets** to set the most you want to spend in a month, for one category or for everything, alone or as a family. You are told at 80% and when it is over.

### Categories, reports and your data

- **Categories:** open **Transactions**, then **Categories**, to add your own, rename them or hide the ones you never use. Each family space has its own.
- **Reports** show what was spent and received in a month, financial year or calendar year. Tap a number to see its transactions.
- **Export:** under **Settings**, download your transactions as CSV or everything as JSON. Cards and bank details are left out.

### Other currencies

When adding an account, choose its currency under **More options** and enter what one unit costs in rupees. Totals stay in rupees. You can change the rate on the account's page, or let an admin turn on **Daily exchange rates** under **Server admin**, which downloads the European Central Bank's public list once a day.

### Cards and bank details

Open an account to save its number, IFSC, branch and more, or **Cards and details** to save a card and the account it uses.

- They are stored encrypted, and shown only after **Show all details**, for 30 seconds.
- You can share one with someone you are connected to, for a day, a week or until you stop it. You are told each time they look, and **Who looked** keeps the full record.
- There is no place for a CVV or PIN, on purpose. Please do not write them in a note.

### Cashback and reward points

Open **Card rewards** and choose **Add rates** for a credit card. Copy the rates from your bank's page, such as 1% on everything and 5% on eating out up to ₹500. For points, also enter what one is worth.

- **Which card should I use?** Choose what you pay for, and see which card gives most, with what its limits still allow.
- See what you earned in this statement. Later enter what the bank really gave, and see if something is missing.
- For points, enter what you received and used. You are told a month before they expire.

All of it is an estimate from the rates you entered. The bank decides.

### Family and friends

Open **Family and friends** to make a family space, invite people, or join with a link someone sent you. People you already share something with get the invitation in the app.

Choose **Connect** to add someone on the same server by email. Once they agree, you can split, save together or share a card. They see nothing of your money by that alone.

Any expense can be shared when you add it, or later from its details: **Split it** with friends, or make it one for your family.

### Goals and family money

Open **Goals** to save for something, alone or in a family space. Link accounts that you use only for that goal, or note by hand what you put aside. You see what is needed each month, and who put in how much.

To move your own money to the family, add a transaction as **Moved** and choose the family account. The family sees the amount and description, but not the account it came from.

### Splitting with friends

Open **Splitting** and make a group for a trip, a flat or a dinner. Add friends by name: they do not need a login, and nobody in a group ever sees your accounts.

- Split equally, by parts or by exact amounts. The app shows who should pay whom.
- Your share counts as your own spending. What others owe you is kept in an account called "Splitting: " and the group's name.
- Say which of your accounts you paid from, or that it is already there from a bank statement. Such a bank transaction must be **Moved** to or from the splitting account, or it counts twice. Only you see this.
- After paying someone back, note it with **Settle up**. The app never moves money.

### AI assistants

Open **AI assistants** and choose **Connect**. You pick what the assistant may see and do:

- **Only look:** it answers questions.
- **Ask before every change:** each change waits for your approval in the app.
- **Do small things directly:** it adds single transactions and changes names or categories in your private space. You can undo them. Amount changes, deletions, several transactions at once, bills, and everything in shared spaces still wait for you.

An assistant can never approve its own requests, or reach people, logins and server settings. You can disconnect it at any time.

- **Claude Code** works with any address your computer can reach.
- **The Claude app and claude.ai** connect over the internet, so your server needs a public `https://` address on port 443.

What an assistant reads is sent to the company that runs it. This app cannot control what happens to it there.

### Reminders

Each person gets one summary a day of payments that need them, at the hour they choose in Settings. It appears under Notifications, and by email if you set `SMTP_URL`. Emails leave out amounts unless the person turns them on. Marking a bill as paid only records it. **The app never moves money.**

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

To run your own copy of the code in Docker instead of the published image, use `docker compose up -d --build`.

The landing page and the documentation are in `site`. This makes the documentation page from this file, and GitHub publishes both when `develop` changes:

```bash
npm run site
```

To publish a version, change `version` in `package.json` and `apps/server/package.json` on `develop`, and open a pull request to `master`. After it is merged, push a tag such as `v0.2.0` from there. GitHub tests it, publishes the image, and makes a release with the install files. It refuses to when a library or the image has a known serious vulnerability with a fix. To check an image yourself, run `.github/scan-image.sh` with its name.

| Folder              | What is in it                                                |
| ------------------- | ------------------------------------------------------------ |
| `apps/web`          | React app                                                    |
| `apps/server`       | NestJS server. Business rules are in `src/core`              |
| `packages/contract` | Types shared by both                                         |
| `site`              | Public landing page. Plain HTML and CSS, not part of the app |

Changes, reports and ideas are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and [SECURITY.md](SECURITY.md) for security problems. **Never post real statements, numbers or names.**

## License

[AGPL-3.0](LICENSE)
