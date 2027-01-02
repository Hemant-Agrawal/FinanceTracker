# RicheButler plan

Self-hosted money manager for India: spending, investments, SIPs and bills in one place, run through your own AI assistant. Built for the owner, their friends and family first.

Status: Release 0 is mostly built in `apps/`, and Release 1 has bills, SIPs, reminders and CSV statement import. Transactions can be edited, and AI assistants connect over MCP. That completes the planned parts of Release 1. Release 2 (investments), Release 3 (goals, moving money between spaces) and Release 4 (splitting) are built, but not yet tried with real files and people. Budgets, net worth with loans, encrypted cards and bank details, own categories, spending reports, data export and other currencies came after them. Done: app layout, Postgres with startup migrations, login, invites, spaces, roles, ledger, audit log, Docker files, encrypted backups with alerts and restore, admin panel, feature flags, notifications tab. Two-factor codes came after that. Not yet: single sign-on. The old Next.js and MongoDB prototype has been removed. It stays in the Git history.

## Spaces and sharing

| Space   | Who             | What they see                                                      |
| ------- | --------------- | ------------------------------------------------------------------ |
| Private | One person      | Everything they own                                                |
| Family  | Spouse, parents | All accounts, SIPs, bills and goals placed there, by role          |
| Group   | Friends, trips  | Only shared expenses and who owes whom. Never accounts or balances |

- An account lives in Private or Family, never both. There are no hidden or balance-only accounts.
- Space roles are owner, editor and viewer. Server roles are admin and member. They are separate.
- The app combines the spaces a person belongs to. Transactions, reports, net worth and investments can be narrowed down to one. That is part of the address of the page, and the next page starts with everything again, so nobody reads a smaller total by mistake.
- Accounts and holdings carry a holder label, such as Self, Spouse or Papa, which does not need a login.
- Splitting works in Group and Family. A person's share lands in their own books.
- Friends can be added by name without a login and claim that identity later by invite.
- Settling up records a payment. The app never moves money.

## Money rules

- Double-entry ledger underneath, simple income and expense screens on top.
- Ids are UUID version 7, made by the app. They sort by time, which keeps indexes small. They say when something was added, which only people who can see it learn.
- Search finds a part of a description, account or category. The index for it is optional: without the Postgres extensions it needs, search is only slower.
- Exact amounts, never floating point. Rupees by default, see Other currencies.
- Transfers between spaces are two linked entries. Each space sees only its own side: the amount, date, description and who added it, but never the other account or space.
- Such a transfer is deleted and restored as one, by someone who may change both spaces. It cannot be edited, or made by an AI assistant.
- Reports follow April to March, with calendar year as an option.
- One rupee expense or income can be divided over several categories. Shared expenses and other currencies keep one.
- A refund belongs to its expense and lowers what was spent there, up to the full amount. It is not income. After a divided expense it goes to the largest part. An expense that was refunded has to lose its refunds before it is changed.
- Each transaction names who has a part in it: those of a split expense, the members of the family it is for, or only its owner. A program or assistant limited to some spaces learns no names from others.
- An account can be checked against the bank. Once both agree, the balance of that day is locked, and the database itself refuses whatever would change it. Names and categories can still change. Unlocking is one button, and is logged.

## Categories

- Every private and family space has its own categories. Owners and editors add, rename, hide and delete them. AI assistants cannot.
- Every category can have an icon. Only its name is saved (`ledger_account.icon`), from the list in `ui/category-icons.tsx`, so a key there never changes. Without one, a starting category keeps its usual icon also after it was renamed.
- Hiding stops offering a category. Its transactions keep it. Only one that was never used can be deleted.
- A category with an open bill or a budget has to be freed first. "Other spending" and "Other income" can be renamed, but always stay, because everything unknown goes there.
- A starting category is still recognised after it was renamed, so imports and shared expenses keep finding it. In a space without the category, a shared expense becomes other spending.

## Other currencies

- Everything is added up in rupees. That cannot be changed. Someone can choose a second currency in their profile. The largest totals are then also shown in it, by the newest daily rate.
- A bank account, cash, card or other account can be in another currency. Each of its transactions stores the amount in that currency and what it was worth in rupees on that day. So budgets, reports and past totals never change with the rate.
- Balances are turned into rupees with the newest rate: the last one typed for that account, or the daily one, whichever is newer.
- Money moved between two currencies needs both amounts. For spending, what the bank really charged in rupees can be typed instead of using the rate.
- Daily rates come from the European Central Bank and start on. An admin can turn them off. It lists about 30 currencies, without the Gulf ones, so those are typed by hand.
- Bills, goals, investments, loans and shared expenses are in rupees only. A foreign expense can be split afterwards, by what it was worth.
- AI assistants can read accounts in other currencies, but not change them.
- How many decimals a currency has is written down in the app, because browsers and servers disagree about some.

## Reports

- What was spent and received in a month, financial year or calendar year, by category, by shop and month by month. Every number opens the transactions behind it.
- Compared with the period before. One that is still running is compared up to the same day.
- Money that was only moved is left out.

## Dashboards

- People put pages of cards together: a number, bars, columns, a line, an area, a ring, a table, or a note. Up to 20 pages with 40 cards.
- A card asks one question: what to add up, by what, split by what, with filters for categories, tags, accounts and names, over a time of its own or of the page.
- The grid has 12 columns. Cards are dragged and resized with the mouse, or placed by numbers. Phones show them in one row after the other and move them with buttons.
- The page has a time, a space, a width, and more or less room between cards.
- A dashboard belongs to one person and holds questions, never amounts. Each card is worked out with the permissions of whoever looks.
- Every change is saved at once and can be undone. Two open windows cannot overwrite each other.

## Tags and files

- Tags are a person's own marks across categories, up to 10 for a transaction. They belong to a space, appear by using them, and go when nothing uses them. Renaming one to the name of another joins the two.
- A transaction with two tags counts for both, so tags can add up to more than the total. Rings do not offer them for that reason.
- Up to 10 pictures or PDFs can be kept with a transaction, 5 MB each and 2 GB in a space. Pictures are made smaller on the device, which also drops where they were taken. The photo of a receipt that was read is kept, unless it is left out.
- Files are in the database, so every backup has them. What a file is, is told by its content. The browser is never allowed to run anything in one.
- Tags and files can change on transactions that are otherwise fixed.

## Access for other programs

- `/api/v1` is for people's own scripts and tools, with a key of its own, not a login. A key reads, or also changes transactions, in the chosen spaces. It never reaches cards, people, logins or settings.
- Its changes happen at once, unlike those of AI assistants, and are marked in the log.
- `/api/v1/openapi.json` describes it. That is made from the same checks that every request goes through, so the two always agree.
- The routes of the app itself are for its own apps, which log in like a person does. `packages/contract/openapi.json` describes those a mobile app needs, in OpenAPI 3.0, so a client can be generated from it. It is made from the checks of the server and the types in `packages/contract`. A test fails when it is out of date.

## Languages

- English, Hindi, German, Spanish and French, chosen on each device. English is written in the code and is also the key, so a missing translation shows in English.
- Messages of the server are found again by their shape and translated on the screen. Emails and notifications on a device stay in English.
- The categories a space starts with are saved in English and only shown in the chosen language, so rules, imports, files and assistants work the same in each. Typing or searching the shown name finds the saved one. Names people choose themselves are never translated.
- Amounts stay in rupees, grouped and shortened in lakh and crore, in every language. Only words and dates change.
- A test fails when a text of the app is missing in one of the languages, or loses a place for a value.
- Texts are whole sentences. One about "you" and one about someone else are two texts, because the verb differs in most languages.

## Data export

- Everyone can download their transactions as CSV, or everything as JSON, with the spaces they belong to.
- Cards and bank details are left out, because the files are not encrypted. Each export is written to the log.
- Texts that a spreadsheet would run as a formula are made harmless.

## Stack

- Backend: NestJS, TypeScript, Drizzle, Postgres. Jobs are queued in Postgres, without Redis.
- Frontend: React, Vite, React Router, TanStack Query, Tailwind, shadcn/ui, Apache ECharts.
- Animation: CSS only. No animation library.
- Tests: Vitest for logic, Playwright for key screens.
- Shipping: Docker Compose and GitHub Actions.
- A profile picture is made a small square on the device, and kept in the database. Only people who share a space or group with someone can load it.
- What people notice in a version goes into `CHANGELOG.md`, under **Unreleased** until the release gives it a number. The release takes its notes from there, and fails without them. The app shows them to admins when an update is out (`updates.ts`), and notifies them once per version, never by email. After the update, that notification counts as read.
- Branches: every change goes to `develop`. The only pull request to `master` is a release, with its version in the title.
- Business rules and permission checks live in a plain TypeScript core. API, MCP and worker are thin callers.

## Name

- The app is called RicheButler, always written like this. Until version 0.1.0 it was FinanceTracker.
- New installs use `richebutler` everywhere a person looks: the Docker project, containers, volumes, database, its user and backup files. Installs from 0.3.4 or older keep `financetracker` in their own files, which keep working.
- Some names nobody sees stay `financetracker` for good: the key that encrypts saved cards, the first line inside a backup, the login cookie, and migrations that already ran. Changing them would lose data or lock people out.

## Running it

- A ready image for amd64 and arm64 is published on GitHub's registry with each version tag. Installing takes `docker-compose.yml` and `.env`, without the source code. `docs/INSTALL-WITH-AI.md` lets an AI agent do it.
- Installing by hand must stay as simple as Immich or n8n: one short `docker-compose.yml`, and an `.env` with only what a person has to look at. The guide shows both to copy. Other settings are optional, explained only in the guide, and reach the app through `env_file`.
- `install.sh` does the same with one command. It creates both secrets, never changes a file that exists, and stops when there is data of an earlier install, because a new password would not open it. CI runs it.
- Containers are named `richebutler_server`, `richebutler_machine_learning` and `richebutler_database`. The volume is `postgres-data` and not `database` as in older files on purpose: otherwise the old and the new Postgres could run on the same data at once.
- `docker compose up` starts the app with Postgres and text recognition. `DB_HOSTNAME`, `DB_USERNAME`, `DB_PASSWORD` and `DB_DATABASE_NAME` say where the database is, named as in Immich. `DATABASE_URL` still works and wins.
- `docker-compose.yml` has no `${NAME:-default}` for ports and no profiles. Someone who wants another port or no text recognition changes the file, as in Immich.
- `APP_URL` is optional. Without it, the app works at every address that leads to it: a change is accepted when the page and the request have the same host, so other sites stay out. Behind HTTPS it is needed, because only then are cookies marked as secure. Email in `SMTP_URL` needs it for its links. When set, no other address works.
- All data stays on the server. S3-compatible storage is only an optional second place for backups.
- Limits such as read-only containers and a network without internet are an optional file in the guide, under Security.
- On startup the app takes a lock, applies pending migrations, then starts. If a migration fails, it refuses to start and shows why.
- Nothing is carried over from MongoDB.

## Login

- Email and password by default, through a maintained login library.
- SMTP and single sign-on are optional.
- An admin sets up the mail server in the app, as in Immich, and never has to edit a file. It is tried with an email to that admin first. The password is encrypted with `APP_SECRET`, never shown again, and only used for the server and login it was entered for. Other admins are told, because links that open a login go through it. `SMTP_URL` still works until something is saved in the app.
- Without `APP_URL`, the admin enters where links in emails lead. It is never taken from a request, because a stranger could then send reset links to a site of their own.
- Invites, password resets and payment reminders can get own words. Warnings about security and backups cannot, so nobody can make them say less.
- Two-factor codes from an authenticator app are optional, and suggested to admins. Turning them on needs the password and one right code. Ten backup codes work once each. Ten wrong codes in a row lock the login for 15 minutes.
- A device can be trusted for 30 days. A password reset ends that. Someone who lost everything is let back in by a server command only, never by an admin in the app.
- Passkeys are optional. The device asks for a finger, face or PIN each time, so a passkey counts as both steps and needs no code. Adding or removing one takes the password. A password reset removes all of them, because one could have been added by whoever is being locked out. They need https and a name, so they do not work at a bare IP address, and stop working when the address of the server changes.
- The first person who opens a new server creates its admin login, as in Immich and n8n. There was a one-time code from the server log before. It was removed to make installing simpler. Compose opens the app to the home network, also as in Immich, and the guides say to create the login right away and to set up HTTPS before real use. `ADMIN_EMAIL` and `ADMIN_PASSWORD` create it before the server listens at all. They are only looked at while nobody has a login.
- Nobody can sign up alone. An admin makes the login and hands over a first password, or sends an invite link. With SMTP, the server also sends the invite or reset link by email. The admin always sees the link too, in case the email does not arrive.
- With SMTP, anyone can ask for a reset link on the sign-in page. The answer is the same for every email and comes before anything is looked up. Each login gets at most 3 an hour, and blocked ones none. Using one ends all others. Two-factor codes are still asked for.
- Emails with such a link are sent at once and never wait in the database, where only the hash of a link is kept. Only admins can send invites by email, so nobody else can make the server write to strangers.
- A login made by an admin can do nothing before its person chooses their own password. The first one then stops working, on every device.
- A server command recovers a locked-out admin.
- One visitor may ask 1,200 times a minute. After 50 wrong passwords in an hour for one email, only networks where that person is logged in may try, so a stranger can neither guess on nor lock them out. Large attacks are for a service in front, which the guide explains.
- Login is rate limited, and people can see and end their active sessions.

## AI access through MCP

| Action                                                          | Default               |
| --------------------------------------------------------------- | --------------------- |
| Search, summaries, reports                                      | Allowed               |
| Add one transaction, change a category, tag or note, in Private | Direct, with undo     |
| Make a dashboard or add a card to one                           | Direct, with undo     |
| Bulk import, amount edits, deletes, any change in Family/Group  | Waits for approval    |
| Members, roles, login, tokens, server settings                  | Never available to AI |

- Each connection has its own access key, sent in the `Authorization` header. Claude supports this on every plan, so there is no OAuth server. Only a hash of the key is stored.
- The assistant acts as its person, limited to the chosen spaces. Every rule is checked again when a request is approved.
- At most 20 direct changes an hour. More, or one that looks like a duplicate, wait for approval.
- In shared spaces, any owner or editor may decide.
- The app shows what a request changes from its own data. The assistant's reason is shown as a quote.
- Everything an assistant did can be undone, unless a person changed it again since.
- New connections start read-only on the Private space. The user chooses spaces and access per connection.
- Approval happens in the app, never in the chat.
- Every AI action is logged on behalf of the user, and any connection can be revoked at once.
- Bank text, emails and imported files are untrusted input and never treated as instructions.

## Kept statements

Asked for by the owner in December 2026. It replaces the earlier choice that neither files nor their passwords reach the server.

- Every imported file is kept exactly as it came: bank and card statements, CAS, demat, trades, EPF, NPS and Wallet. A protected PDF stays protected, and its password is not stored with it.
- Files are encrypted with a key made from `APP_SECRET`, in the database, so every backup has them. The limits are 15 MB for a file and 2 GB for a person.
- Only the person who uploaded a file can see or delete it, also in a shared space. A CAS shows a PAN and everything someone owns, which is more than its rows.
- Undoing an import deletes its file, unless another import or account still uses it. Deleting a file leaves the transactions.
- Passwords of files can be saved, or only a hint. Both are optional, encrypted, and only for that person. The browser fetches them when a file needs one and tries them. A CAS password is often the PAN, so treat them like cards.
- `lib/statement-kind.ts` recognises what a file is by its words: the kind, the bank, and the last digits. It only decides where the file goes. When more than one account fits, the app asks.
- Not read: the weekly and monthly statements of Upstox. They are recognised by their file names, and the app says so.

## Statement import

- CSV, Excel and PDF. The columns are guessed, can be corrected, and are remembered per account and layout.
- The browser opens the file, also a protected PDF, and sends its rows as CSV. So all formats share the same checks. The original is sent only after the import, to be kept, see Kept statements.
- Excel files are read by our own small reader. The usual library is large, and its public version has known weaknesses.
- Every bank draws its own PDF, so nothing is made for one bank. A row starts with a date and ends with amounts. The printed balance decides between money in and out, and days on which it does not fit are named before the import.
- A line is identified by account, date, amount, bank text, and how often it appears that day. The same line can never come in twice, even from overlapping files.
- A transaction with the same amount within 3 days is offered as the same one. This also covers moved money that appears in both accounts' statements.
- Each account remembers the day its balance was entered. Older imported rows are already part of that balance, so the opening balance is moved back instead.
- If the file has a balance column, the result is compared with the bank's own balance.
- A statement of an account that is not in the app yet can make it, named after the bank and the last digits. It is made in the same step as its rows, so a look at the file leaves nothing behind, and undoing the import removes it. It ends with the printed balance, or with one the person types. Without either it starts at zero before the first row.
- The date, amount and account of an imported transaction cannot be edited. Its name and category can.
- An import can be undone as a whole, unless one of its transactions paid a bill.
- The original is stored, see Kept statements. The bank's text of each imported row is too, so its origin can be checked later.

## Moving from another app

- Wallet by BudgetBakers: its export holds all accounts in one file. Each account goes into a new one, one that is there, or is left out. Categories are matched, or made new.
- The two rows of moved money become one transaction. A side without its other half is spending or income that waits to be checked.
- The file does not say what an account started with, so the person enters what is in it today, and the opening balance is worked back from that.
- What a foreign row was worth is taken from the file when the main currency of Wallet was the rupee.
- Rows of another app were written by a person, so a later bank statement may differ by up to 3 days and still be the same payment.
- Undoing also removes accounts and categories that were made for the file, unless something else uses them.

## Text recognition

- An optional container of its own, `machine-learning`, after the example of Immich. It gets a picture and gives back words with their place. It knows nothing about money, stores nothing, and sends nothing out. On by default, and turned off by deleting its part of `docker-compose.yml`. The app looks if it is there, and works without it.
- It uses the PaddleOCR models through RapidOCR. They are part of the image, so nothing is downloaded later.
- The app's own statement reader does the thinking, with the same checks against the printed balance as for a PDF. A small general model (Qwen3-VL 2B) was tried in its place: it swapped money in and out, made up rows, and needed about 4 GB.
- The browser opens the file and draws scanned pages. The server gets pictures only, passes them on, and keeps nothing.
- FFmpeg is taken out of OpenCV while the image is built, because it is never used and brought many weaknesses. Only JPEG is accepted.
- Receipts fill in the form for an expense, instead of being imported: there the person can correct the amount, split it or give it to the family. What was not found is said, never guessed.

## Suggesting categories

- In this order: the person's rules, where they put the same payee before, a built-in list of shops and words, and a category of their own that is named in the text. Otherwise nothing is suggested.
- Small language models were measured against this in December 2026, with 72 made-up and real shop names the list was not written for: the old list knew 14, the longer one 43 without a mistake. The best model (bge-small) added 9 more and 3 wrong ones, so none is used. It can be measured again when real use shows what is missing.
- What people type is sent to their own server only, and not kept until they save.

## Reading files with AI

- Off until an admin enters an API key for Claude, or the address of a model that answers like OpenAI, for example on their own computer. The app's own reader always comes first, and works without it.
- This is the one case in which the content of a file leaves the browser. The person sees the text or picture and the name of the computer it goes to, and sends it with a tap.
- The browser hides PAN, email addresses and long numbers, and the text can be edited. Neither the file nor its password is sent. The server keeps nothing, and logs only that a file was read and where.
- The answer is treated like a file from a stranger: checked line by line, compared with the text that was sent, and then goes through the normal import with its preview, duplicates and undo.
- One setting for the whole server. The key is encrypted with `APP_SECRET`, moves along when that changes, and is never sent to an address other than the one it was entered for.
- Plain http is only allowed inside the own network.

## Investments

- Add and Import are two buttons. Add is for one investment typed by hand, and has no loans. Import is for files and brokers.
- Every import shows first what is new, what changes, with the number before and after, and what stays the same. The server works that out (`before` and `after` of the previews), so the browser and the app say the same.
- Mutual funds: CAS upload, daily AMFI prices, returns (XIRR), SIP reminders.
- Stocks and ETFs: CSV or Excel import of trades, with columns that can be matched by hand. Splits, bonuses, IPO shares and dividends are added by hand.
- CAS from NSDL or CDSL: what is held on one day, without costs. Units, price and value are found by their sum, so a misread number is never imported.
- Such a plain count follows the next statement. Trades explain it later, and must lead to the same number to take its place. Where there are trades already, a statement never changes them.
- One investment account holds one demat account. Another one is refused, because its shares would look sold.
- The browser leaves out everything personal of that CAS too, and sends only the last four digits of each account.
- EPF passbook and NPS statement: the browser reads the value and fills in the form. The person saves it. The EPS part is a pension and no balance, so it is not counted.
- A stock that sold more than it had is not imported until what is missing is added.
- Splits and bonuses are replayed by date, so trades added later still count correctly, and older prices are adjusted. Only whole shares are added, because fractions are paid in cash.
- Shares bought and sold on one day are matched with each other first. After that the oldest shares are sold first.
- A stock's price is the newest of the last trade, a price typed by hand and, for ETFs, AMFI's list. There is no automatic share price until the exchanges' terms are checked.
- An investment account holds funds, stocks or one investment entered by hand, never a mix.
- Nobody has to add such an account. An import, a broker, a SIP or a stock added by hand makes the one it needs, in the same step as what goes into it, so a failed import leaves none behind. Accounts people added themselves stay and can be chosen.
- Someone with an investment account that has only a typed balance is asked whether it is the same money, because a new account beside it would count twice.
- Deposits, bonds, PPF, EPF, NPS, insurance, real estate, gold, vehicles, US stocks, crypto and money lent: value entered by hand, with what fits, such as rate or maturity date. Each has an account of its own.
- Such an account is worth the last typed value plus money moved in after that day. No interest or gold price is worked out.
- Owners are reminded a week before something matures, on the day, and weekly until it is closed. Closing can move the money to an account, and can be undone.
- The totals include them. The yearly return at the top covers funds and stocks only.
- Investments are grouped by category, each with its value, what was put in, its absolute and its yearly return. What is typed in has a yearly return only when its first value is what was paid on that day. It runs until the last typed value, never to today, because nobody knows what happened since. A category has one only when all in it do.
- The fund house is told from the start of a fund's name (`core/fund-houses.ts`), because statements do not name it reliably. The broker is known only for an account that the person connected to one. Others in the space see the account instead, because the connection is personal.
- Re-importing never duplicates. If units do not match the statement, the import stops and shows the mismatch.
- The browser opens the CAS and sends its rows without PAN, email and address. The protected PDF is kept after the import, see Kept statements.
- The full folio number is not stored, only its last 4 digits and a fingerprint that recognises it in the next statement.
- Every line is checked against the unit balance printed next to it, so a missing or misread line stops that fund.
- An investment account with funds shows what they are worth, plus money moved in after the last statement.
- Tax on selling is worked out by `core/tax.ts` from each purchase, with the rates since 23 July 2024. Look at them again after each budget. It is an estimate and no advice, and the page says so.
- Cost sells the oldest units first. The yearly return needs the full history and 90 days, otherwise it stays empty.
- Fund names and prices from a statement are only used for that person's holding. Shared prices come only from AMFI.
- Daily AMFI prices start on. AMFI allows its site for personal, non-commercial use, so an admin whom that does not fit turns them off. Only prices of funds held on the server are kept.
- The newest import of an account can be undone.
- Facts only. The app gives no investment advice.

## Broker connections

- Zerodha, Upstox, Groww and INDmoney, with a key each person makes for themselves at their broker. RicheButler has no key of its own, because brokers do not allow one to be shared, and there is no company behind it that could register.
- It only reads what is held and the average price. There is no code that places an order.
- Brokers end every access each night. So nothing runs by itself: the person taps Update, allows it at the broker, sees what would change, and saves it.
- The key and secret are encrypted like cards, and belong to one person, also when the account is a family's. The token of the day is never stored. INDmoney needs a token that is pasted each time, because the other way would mean keeping someone's MPIN here.
- A list counts shares like a demat statement, and follows the same rules: the next one follows, trades are never changed by it, and a full list of trades takes its place. It is dated the day before, because today's purchases are listed tomorrow.
- The average price of the broker gives the cost, as long as the number of shares is the one it was for. There is no yearly return and no tax from it, because the days of purchase are missing.
- One investment account holds one broker. An empty list is refused, because it would look as if everything had been sold.
- KFintech is a registrar of mutual funds, not a broker, and has no access for programs like this one. MF Central stopped giving data to other apps in 2025. The CAS covers its funds.
- Costs, as looked up in December 2026: Zerodha (Personal), Upstox and INDmoney are free, Groww charges ₹499 a month plus tax. A fixed internet address is not needed for reading this way.

## Rules and the review list

- A rule says that whatever contains a text goes into a category, and can give it a better name. Each space has its own. The longest text that fits wins.
- Rules sort statements and bank messages. Entries typed by hand are left alone. A rule can also be applied to older transactions, after showing how many it would change.
- What came in by itself and was not sure waits under "To check". It already counts, so balances stay right. A row the person sorted during the import, or that a rule sorted, does not wait.

## Bank messages

- A phone passes on the text messages of the bank to `/bank-messages`. The app has no access to a phone, so the person sets up iPhone Shortcuts or an Android automation app.
- The server reads amount, payee, date and last digits by itself, without AI and without any outside service. The text is forgotten. Only a fingerprint stays, to notice the same message twice.
- Each phone has its own key. It can only add payments and gets no answer about anyone's money. Only a hash of it is stored.
- Codes, offers, requests and failed payments are ignored. Anything else that is not understood is ignored too, and nothing is made up.
- The first message about new last digits asks for the account, and then remembers it. One about a day that was already checked against the bank waits until the account is unlocked.
- A payment that was already typed by hand, of the same amount and within a day, is not added again.
- Many banks print what is left in the account. The newest such balance of a bank account is kept, and compared with the app each time (`core/bank-balances.ts`). When they differ, the account says so. Nothing is corrected by itself, and no day is locked by it.
- It also agrees when the app had that balance at any moment of that day, because the day goes on after a message. A limit left on a card is no balance and is left out.
- There is no direct connection to banks. India's Account Aggregator network only gives data to companies under a financial regulator, and its rules for looking at one's own data forbid passing it on by itself. Checked in December 2026.

## Bank mail from Gmail

- Read through the Gmail API with the permission to read only. Each person makes a Google client of their own, so there is no company in between, and no client of ours that Google would have to audit. An app password would be quicker to set up, but could also send and delete mail.
- ICICI sends two mails for a standing instruction. Only the usual card alert is read, so that it counts once.
- Google sends people back to an address on their own computer, where nothing answers. They paste it into the app. So it works without HTTPS and at any address of the server.
- Every 15 minutes, the server asks for mail of known banks and registrars, never for all mail. A mail is read by the same reader as text messages (`core/bank-mail.ts` puts it into their words) and forgotten. Only the payment and a fingerprint stay.
- Anyone can write a mail that looks like one of a bank. So Google's own check of the sender has to fit the address of the bank. Only banks can have an address in `bank.in`.
- A payment has at most one text message and one mail. The number of the bank decides whether two are the same, otherwise the day, amount and account.
- These wait for a yes, and do not count before: an unconfirmed sender, a second mail that looks the same, and at least ₹10,000 that is over three times the largest payment of that account in 180 days, once there are ten.
- Payments from before the connection are never read, because the balances have them already.
- A CAS is found too, but the server cannot open it. The browser gets the protected PDF through the server, and opens it as an uploaded one, with a saved password if there is one. It is kept once it is imported. Statements are read while the app is open, and not in the background.
- It always waits under "To check", also when it only carries on what is here: nothing is imported before the person has seen what changes. `readStatement` only says what does not fit.

## Calendar and forecast

- Milestones (`core/milestones.ts`) are worked out each time and never stored, so a correction changes them too. Net worth counts only levels it reaches for the first time, and none in the first month, when people still type in what they have.
- For 60 days ahead, the balance of bank and cash accounts is worked out day by day from open bills, SIPs, EMIs, card payments and expected income. Late payments are expected today.
- Everyday spending is the average of the last three months without bills, and can be left out. It is an estimate, and says so.
- It names each account that would run short, on which day, and because of what.
- Maturing deposits are shown but not counted, because it is not known where the money goes.
- Expected income is a bill in the other direction. It is never "due", and the app does not remind of it as something to pay.

- "Can I afford it?" puts a purchase into the same forecast, at once or in up to 12 monthly parts, always with everyday spending. When it does not fit, it names the first day on which it would. Nothing is saved.

## Bank check

- Looks for what a bank did differently from what it should: its fees, the same payment twice within a day, monthly payments that went up, too little savings interest, loans of which more is owed than the EMIs and the rate explain, fixed deposits that paid out too little, and missing cashback.
- Everything is worked out from what is written down here, each time, and nothing is sent anywhere. These are hints. Records can be incomplete, banks round, and tax is taken off some interest. So small differences are left out.
- Refunded payments do not count. Paying the same shop twice in a day three times or more is a habit, not a mistake.
- Savings interest is compared with a rate that a person types. Without it, the page still says what the account really paid.
- A finding can be marked as done, for everyone in the space. AI assistants can read the list, but not change it.

## On a phone

- The web app can be installed from the browser, with a button under **Settings**, **Get the app** where the browser allows it. That page also leads to the Android app. The app for iOS is not in the App Store yet, and Apple allows no installing from a website.
- Adding money without a connection is a switch for each device, off at first, because it keeps account names, balances and categories on that device. Turning it off or logging out deletes them.
- Entries wait on the device and are sent when the server answers. Each has its id from the start, so sending twice adds it once. What the server refuses stays there with the reason. Entries that were not sent yet stay on the device after logging out, for the person who made them.
- Only adding works without a connection, not looking things up, splitting or changing. It needs HTTPS.

## Mobile app

`apps/mobile` is an app for Android and iOS, made with Flutter. It talks to one server that the person types in, and needs no other service.

- The first version has the server address, login with two-factor and backup codes, Today, accounts, the list of transactions with search and filters, and adding, changing and deleting one. The other sections of the browser follow one by one, and open from the menu behind the picture of the person: budgets, bills, the calendar, goals, net worth, investments, loans, reports, custom dashboards, the bank check, importing statements of banks, cards and investments and files of Wallet, bank messages and mail, connected brokers, kept statements, categories, tags and rules, what is to check, splitting, family and friends, the family handover, and someone's profile, login, notifications, history, data, AI assistants and API keys are there. Cards, bank details and rewards open from the accounts. What only an admin of the server needs stays in the browser. So do adding a passkey, because phones tie those to the addresses an app was built for, notifications while the app is closed, because those of a phone go through Google or Apple and need a key that every server would share, and adding money without a connection.
- A custom dashboard is the same one as in the browser. A phone shows its cards below each other, moves them with a menu, and offers four sizes. The exact place and size, and the width of the page, are only set in the browser, and the app keeps them.
- Photos and files are chosen on the phone's own pages, so the app needs no access to all of them. A photo is made smaller and loses what the phone hides in it, such as the place, before it is sent. A statement or PDF opens in another app. That needs a copy on the phone, which is deleted before the next one, when the app starts and when someone signs out.
- Statements and receipts are read on the phone by the code of the website, so a file gives the same rows in both, and a fix counts for both. `apps/web/src/phone-reader` packs it into `apps/mobile/assets/reader`, which a test keeps up to date. It runs in a web view that nobody sees, with a page that may not load anything. The file goes in and its rows come out.
- The server speaks English. The app says its messages, and the lines of the history, in the chosen language with the translations of the website. `npm run words -w @richebutler/web` packs them into `apps/mobile/assets/words`, which a test keeps up to date.
- Two-factor codes are turned on with a link that opens the authenticator app, because that is mostly on the same phone. The website shows a code to scan.
- Rules stay on the server. The app shows what it returns, and only checks whether something was typed.
- It logs in like the web app, with the same session cookie. That is in the Keychain of iOS or encrypted with the Keystore of Android, and left out of backups. It is only ever sent to the address that was typed first, and to the one in the home network below. Changes carry the address the server goes by as `Origin`, because the server refuses them otherwise.
- An address without `https://` is tried with encryption first. Plain http is allowed, because a server at home often has no certificate, and the login page warns about it. An invalid certificate is an error and never a reason to fall back to http.
- A second address can be added for the home network, as in Immich. Immich goes by the name of the Wi-Fi, which needs the location permission and proves nothing, because anyone can name their Wi-Fi the same. Here the server proves itself instead (`core/home-network.ts`): the app sends a random value, and the server answers with an HMAC made with a key the phone got while signed in. Without the right answer, nothing else is sent there.
- The server only proves itself to requests from a private network that no proxy passed on from outside. Otherwise a stranger's computer could fetch the answer from the real server. The proof counts for 10 seconds, because a phone can change its network at any time.
- The answer also says which `Origin` the server expects. With `APP_URL`, that stays the main address, so the check on the server is the same for both ways.
- A failed read is tried once more the other way. A change is not, because it may have arrived.
- The client in `apps/mobile/openapi` is generated from `packages/contract/openapi.json` and never edited. A test fails when it is older than the description. Values that only a newer server knows do not stop the app.
- The app has its own version and its own `CHANGELOG.md`, apart from those of the server. A tag such as `android-v0.1.0` releases it, and `v0.3.10` releases the server. Neither starts the other.
- The Android app is an APK on GitHub, without the Play Store. The release `android-latest` always holds the newest one, so its address never changes. No release of the app may become the latest one of GitHub, because `install.sh` is downloaded from there.
- All Android versions are signed with one key, which only the owner of the repository has. Phones refuse updates with another one. The release compares it with the version before.
- `oldestServer` in `lib/version.dart` is the oldest server the app works with. It tells people to update an older one. CI checks that this server already sends everything the app requires.
- Installed apps are not updated together with the server. So a route or field in `openapi.json` is never removed or given another meaning.
- A new transaction gets its id on the phone, so sending it again after a lost connection does not add it twice.

## Loans and net worth

- A loan is an account below zero with its lender, rate and EMI. It is no investment, and never counts in returns.
- What is still owed is typed from the lender's statement. Money moved into the loan lowers it until then. The time left is worked out from rate and EMI, as an estimate.
- An EMI bill stays an expense. The app does not split it into interest and repayment.
- A payment can be marked as an EMI or a prepayment (`loan_payment`). An EMI can stay spending. A prepayment always moves money into the loan, so spending that is marked as one is turned into that. Moved money of exactly the EMI counts as one without a mark, and so does an EMI bill when only one loan has that EMI. The loan lists them all.
- Loans have a page of their own, with the interest still to come for each and the dearest first.
- A prepayment can be tried out: once, with every EMI, now or later, to finish sooner or for a smaller EMI, less the fee of the lender. It shows what waiting costs. Interest is worked out with a monthly rest, as banks in India do.
- What could be spared is the lowest point of each bank account in the next 60 days, less another month of everyday spending. The app says what a payment saves and what it compares to, and gives no advice on investing instead.
- Net worth is the sum of all accounts, shown by class: what is owned, and what is owed.
- Net worth over time is worked out from the ledger for the last day of each month. Investments count at the newest price known by then, so months before the first price are less exact. Charts ask for a range instead of months, and get at most 60 days spread evenly over it.

## Budgets

- A budget is the most to spend in a month, for one category or for everything, in a private or family space. It starts again each month. Each budget can carry over what was left, or what was too much, from the month it is turned on. Months that are over keep the amount they had.
- In a family space it counts what everyone spends for the family. Owners and editors set it.
- People are told once at 80% and once when it is over, without amounts.

## Cards and bank details

- Details such as account number, IFSC, branch, customer ID and card number belong to the person who saved them, also when the account is in a family space.
- They are encrypted with a key made from `APP_SECRET` (AES-256-GCM), each tied to its own row. Lists show only the last four digits.
- `APP_SECRET` can be changed by a server command, all at once or not at all, together with what is in the family handover. The database keeps a fingerprint of the one in use, and the app does not start with another.
- There are no fields for CVV or PIN, on purpose. With them, one look would be enough to spend.
- They can be shared with people one is connected to, for a day, a week or until stopped. Sharing ends when the two are no longer connected.
- Opening the details takes a tap, hides again after 30 seconds, and is limited to 60 an hour. Each look is written to the log that cannot be changed. When someone else looks, the owner is told in the app, and by email within minutes if the server can send email.
- The owner sees the whole log. Whoever it is shared with sees their own part, but not who else has it.
- AI assistants and admins cannot reach them.

## Family handover

- One person writes down what the family needs to know: a letter, and for each account the nominee, the papers and whom to call. Things that are not in the app, such as a locker or a will, can be added. All of it is encrypted like bank details.
- Up to 5 people one knows can be trusted with it. They see nothing until they ask and the owner agrees, or does not answer for the chosen time, from 7 to 180 days.
- The owner is warned at once, every week, and 3 days before, in the app and by email. These cannot be turned off. One tap says no, and the other person can ask again after 7 days.
- It never opens by the clock alone. The last warning must have been sent 3 days before, also when the server was off for weeks. While the login of the owner is blocked, nobody can ask, and the time starts again afterwards, so an admin cannot use it to get in.
- What opens: the private space with its accounts, funds, bills and bank details, and family accounts the owner wrote something about, without their sums. Cards show only their last digits, to have them cancelled. The owner decides whether amounts are shown.
- Every look is written to the log, and the owner is told once a day. The owner can close it again at any time. It also ends when the two do not know each other any more.
- Whoever runs the server could read the database anyway, see Cards and bank details. AI assistants, API keys and exports never reach it.
- Once a year the owner is asked whether it is still right.

## Card rewards

- People enter the rates of their cards themselves, because banks change them often and no free list can be trusted. A card gives cashback in percent, or points for every so many rupees.
- A special rate counts for categories, for shops, or both. A shop is more exact than a category, and a longer name more exact than a short one. A rate of 0 stands for what earns nothing.
- Limits count per statement, for a special rate and for the whole card. Without a statement day, a statement is a calendar month.
- Rewards are worked out from the payments each time and never stored. Refunds take them back. It is an estimate: past statements use the rates of today.
- A payment for friends or a family counts in full, because the bank rewards all of it.
- Each payment shows its own reward (`withRewards`). It is worked out with the whole statement, so limits count, and all of them add up to the statement.
- The day of the bill, the yearly fee and the goals belong to the card (`card_terms`, `card_goal`), also without rates. A year runs from one fee to the next, months and quarters are those of the calendar. Payments that earn nothing can be left out of goals, as most banks do.
- "Which card should I use?" compares what each card gives for one payment, with what its limits still allow.
- What the bank really gave is typed in and compared. This adds no transaction, because cashback already arrives with the statement.
- Points that were received can be used up and can expire. Those that expire first are used first. Owners are told once, a month before.
- Only credit cards in rupees. Everyone in a space sees its cards' rates, and editors change them. AI assistants cannot.

## Accounts and cards

- Every login starts with an account **Cash**, empty. No bank says what it holds, so its owner counts it, which moves the opening balance. It comes after bank accounts and cards, so it is never chosen by itself. Families start without one.
- Accounts shows own accounts on the left, and what is owed on the right: credit cards with the day their bill is due, and loans with their EMI. Investments and property are a single row on the left, Others, which opens to a total for each category, such as mutual funds or gold, because their pages are under Wealth. An investment account with only a typed balance keeps a row of its own. What belongs to families, and cards others share, comes last, each with a badge that names where it is from.
- The day a card is due comes from the bill that pays it off, so there is one place for it and one reminder.
- Cards are a part of Accounts: credit cards with what is owed, and saved cards. What one card gives, and its bill, fee and goals, are on the page of that card. **All cards** only has what is about several: which one to use, and the saved details.

## Splitting

- Groups are for friends and hold only shared expenses. Accounts, bills and goals cannot be put in one, and AI assistants cannot see them. They only see the total with each friend, when they may read the private space. Family spaces can be split in too.
- Percentages and adjustments are worked out in the app, and saved as exact amounts.
- An expense is split equally, by parts or by exact amounts. Paise that cannot be split go to the first people, so nothing is lost.
- A group is no account. Everyone with a login has one hidden place per group in their books (`forSplitting`). Their share is spent from it, and money they really paid is moved into it, so its balance is what they are owed or owe. Without it, paying for others would look like losing money. It is never listed as an account: `listAccounts` leaves it out, and only what adds everything up uses `listBooks`, such as net worth and the export. It stops counting once the group is deleted, because everyone was settled then.
- Only the person themself says which of their accounts money left or reached. Others never see it. If it came with a bank statement, the app offers the transactions that fit, up to 10 days apart, and turns the chosen one into money moved. Undoing makes it ordinary income or spending again.
- Changing, deleting or restoring an expense changes everyone's books with it. Those transactions cannot be changed anywhere else.
- Balances are settled with few payments. That can suggest paying someone you did not share an expense with.
- A friend is only a name at first. An invite made for that name hands over the name and its history, once.
- Someone who leaves keeps their books as they are, and gets their place back when they return.
- A group can be deleted once everyone is settled.

- A friend has a page over all groups (`listBetween`): what is open in each, and what the two paid for each other. It only looks at groups the person is in, and leaves out what a third one paid.
- Anyone can be split with directly. The group with exactly these people is used, or made.
- An own expense can be split later. It then becomes the money that was paid, so an imported one still matches the bank. Its amount, date and payer are fixed, and it turns back when the shared expense is deleted.

## Inviting people

- People only see others they are connected to, or share a family or group with. Nobody can look through the logins of a server.
- Anyone can ask to connect by email, and the other person has to agree. The app never says whether an email has a login. Being connected shows nothing of each other's money.
- Someone known gets the invitation in the app and accepts or declines it there. Anyone else gets a link.
- An own expense can be made for a family. It then counts as the family's spending, without going through a family account, and can be taken back.

## Goals

- A goal belongs to one space, with a target and an optional date. The app shows what is needed each month to get there.
- Its savings are the balances of accounts used only for it, plus money noted by hand. A note moves no money.
- Money moved into such an account from someone's own space counts as that person's share. The rest goes to the account's holder, or to "Shared money".
- People are named by hand, so family members do not need a login.
- An account can belong to one open goal. Finished goals can be opened again.

## Reminders and notifications

- Daily email digest, a notifications tab, and notifications on phones and computers. Telegram is an optional add-on.
- Default timing is 3 days before and on the day, adjustable per item, respecting timezone and quiet hours.
- SIP reminders warn when the paying account looks short.
- A payment is reminded of once ahead of time, once on the day, then once a week while late. If the server was off that day, the reminder comes with the next summary.
- The oldest open payment of a bill is always the next one to pay. It can be paid with a new transaction, matched to one already there, or skipped, and the last step can be undone.
- "Left to spend" sets aside unpaid bills, EMIs and SIPs up to the end of the month. Card payments are not set aside, because what was bought already counts as spent.
- Bills on the 29th to 31st move to the last day of shorter months, and back again after.
- Bills stay due until paid. Emails hide amounts by default. Family reminders go to the person responsible.
- The notifications tab also shows AI approvals, invites, and failed imports or backups. Today it covers login security, people joining or leaving spaces, and backups.
- People can turn off messages about people. Security and backup messages are always on.
- Notifications never contain amounts.

## Notifications on a device

- A switch for each device, off at first. It belongs to one login: logging out, ending that login or a new password ends it.
- They travel through the service of the browser's maker (Google, Apple, Mozilla or Microsoft). Each is encrypted for that one browser, so the service sees when something is sent, but not what. The server calls no other addresses, because the browser names them.
- The keys of the server are worked out from `APP_SECRET`, so there is nothing to set up or store.
- Messages about people and backups wait from 10 at night to 7 in the morning. Payments come at the hour the person chose. Security and approvals come at once.
- What was already read in the app is not sent. What could not be sent within a day is dropped, and stays in the notifications tab.
- Showing them is the work of a small script of its own, `push.js`. So turning them on does not keep account names or balances on the device.

## Admin panel and feature flags

- A setting such as `FEATURE_REWARDS=0` or `=1` fixes a feature for the whole server. It wins over the switch in the app, whose choice is kept for when the line is taken out again. The name is `FEATURE_` and the key of the feature. A new feature needs a line in the guide under Settings, which a test checks.

- Admin panel: users, invites, feature flags, email test, backups, background jobs, version.
- Blocking a login logs the person out and stops sign-in. Nothing they own is deleted. At least one working admin always remains.
- Every finished feature starts on. Unfinished features start off, which also hides them from the menu.
- It never shows anyone's private money data.
- Feature flags are simple switches in Postgres. They hide features. Permissions protect data.

## History

- What people did with their own money is under Settings, **History**. What was done to the server is a log of its own for admins, **Audit log**. Neither ever shows in the other.
- Both are read on from the last line seen (`before`), not by page number, so new lines on top never shift or repeat others. Only the lines in sight are drawn.

- Every change writes a line to `audit_log` in the same database transaction. That log is permanent and holds no amounts.
- `history_detail` holds the name of the thing and its old and new values, in names instead of ids (`core/picture.ts`). It cannot be changed or deleted either, but goes with its space.
- To record a new kind of change: take a picture before it, and pass it to `audit()`. The picture after it is taken there.
- Everyone in a space sees its lines. Lines without a space are for the person they are about. Admins see what was done to the server, never money or when others log in.

## What people type

- Input is checked in one place, `http/input.ts`, for the app, and with the same rules for the API and assistants.
- Hidden characters are taken out of every text (`core/clean-text.ts`), so no name looks empty or reads differently than it is. Passwords stay as typed.
- Years go from 1900 to 2199. What happened may be up to a year ahead. A bill may start up to ten years ago.
- A refusal says what to do in plain words, and is translated. Texts of a library never reach a person.
- `test/misuse.test.ts` puts nonsense into every field of every address, and `test/privacy.test.ts` the ids of other people. New addresses are part of both by themselves. Ones that take a body need an example in `test/household.ts`.
- Only the login addresses in `OPEN_PATHS` (`auth.ts`) answer. The library behind them has many more.
- When the mail server cannot be reached, one try is enough: everything that is due waits for the next round.

## Security and privacy

- Integration tokens and two-factor secrets are encrypted by the app. PAN and full folio numbers are never stored.
- Card and bank details are encrypted too. Whoever runs the server has both the database and `APP_SECRET`, so they could still open them.
- Someone with direct database access can read other data. The app says so plainly.
- Daily encrypted backups, keeping 7 daily and 4 weekly copies, with optional S3-compatible storage.
- Admins are alerted when a backup fails or is older than two days. Restore is tested in CI.
- The backup key is shown once when backups are turned on, to be saved elsewhere. The server keeps only the half that can create backups, not open them.
- Login sessions are left out of backups, so everyone logs in again after a restore.
- No telemetry. Logs never contain amounts, tokens or email content.

## License

- AGPL-3.0, everything free, no contributor agreement.
- Only permissively licensed libraries in the app. The separate image for text recognition also has a few under the LGPL and MPL, unchanged, such as GEOS inside Shapely. Their licence texts ship with the app, at `/third-party-notices.txt`.

## Build order

0. Foundation: app layout, themes, login, spaces, roles, ledger, audit log, notifications, flags, admin panel, Docker, backups
1. Daily use: accounts, transactions, CSV statement import, reminders, MCP
2. Investments
3. Family and goals
4. Splitting
5. Gmail import

Each release is used for real for two weeks before the next one starts.

First step: app shell, today screen and transactions table on marked sample data, then stop for review.

## Production readiness

`docs/PRODUCTION-CHECKLIST.md` lists what a system with people's money needs, what is done, and what is measured. No release and no merge before the owner says it is enough.

## Not planned

Envelope budgeting, plugins, built-in chat, placing trades, tax reports, moving money, WhatsApp.

## Still open

- CAS import is tested with made-up PDFs in the CAMS and KFintech layout, and with lines in the variants that others who read these files describe. It still has to be tried with real statements.
- Usage terms for exchange price files need checking.
- The account statement of HDFC, the card statements of HDFC, ICICI and Scapia, and the CAS of CDSL were tried once with real files, which are not kept. Statements of other banks, the CAS of NSDL, the EPF passbook and the NPS statement are tested only with made-up files in the usual layouts. Not read yet, but refused: statements with dates without a year or amounts without paise, such as the PDF of Paytm. Its Excel file works. In statements that centre each row, a part of a description can land at the row before. Amounts stay right.
- Brokers are tested only with made-up answers in the documented form. Each still has to be tried with a real account, above all how pledged shares and those bought the day before are counted.
- Bank mail was compared with real mails of HDFC, ICICI and Scapia Federal in December 2026, and the tests copy their wording. Other banks are tested only with made-up mails. Connecting to a real Google account and opening a real CAS from mail still have to be tried.
- Excel files with a password cannot be opened.
- Bank messages are read by the usual shapes, tested with made-up ones in the known wording of the larger banks. Real messages of each bank, with the details removed, still have to be tried.
- The Hindi, German, Spanish and French texts were written by an AI and have not been read by native speakers yet.
