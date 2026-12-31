# Production checklist

What a system that holds people's money needs before others rely on it, in this order: security, reliability, speed, scale. Checked against the code on 27 December 2026.

- [x] is done and tested. The text says how.
- [ ] is open. **Must** comes before the first real users outside the house, **should** soon after, **later** only when the stated limit is reached.

## 1. Encryption and data security

### Encryption

- [x] **Card and bank details** are encrypted one by one with AES-256-GCM, tied to their row, with a key from `APP_SECRET`. A copied database shows only the label.
- [x] **Backups** are encrypted with [age](https://age-encryption.org) before they touch the disk. The server holds only the half that can create them.
- [x] **Passwords** are hashed with scrypt. Access keys of AI assistants, invites and reset links are stored as hashes only.
- [x] **Two-factor secrets and backup codes** are encrypted in the database.
- [ ] **Must: HTTPS in front of the app** as soon as anyone reaches it from another device. The app sets secure cookies and HSTS by itself when `APP_URL` starts with `https`. See the README for a reverse proxy.
- [ ] **Must: encrypt the disk** of the server (LUKS, FileVault or the like). Amounts, names and descriptions are readable for whoever takes the disk. Encrypting them inside the database would end searching, sorting and adding them up, so this belongs to the disk.
- [x] **`APP_SECRET` can be changed** with one command. It encrypts saved cards and two-factor secrets again in a single database transaction, checks each one, and logs everyone out. The app refuses to start with a secret that does not fit its data, so nothing is ever saved with two keys. Mutual fund folios are recognised by their last digits and entries until the next statement renews their fingerprint.
- [ ] **Should: TLS to the database** when it runs on another computer: `?sslmode=verify-full` in `DATABASE_URL`. Not needed for the bundled one, which is only reachable inside Docker.

### Getting in

- [x] No public sign-up. The first person to open a new server becomes its admin, and everyone else needs an invite. Until then, anyone who can reach the address could be first. Compose opens it to the home network, so the guides say to create the login right after the start.
- [x] **Two-factor codes**, with backup codes, trusted devices and a lock after ten wrong codes.
- [x] Sign-in is limited to 5 tries a minute for each address. Sessions can be seen and ended, and end when a password changes.
- [x] **Guessing from many addresses** is stopped too: after 50 wrong passwords in an hour for one email, only networks where that person is logged in may try. The person is told.
- [x] Changes sent from other websites are refused, twice: by the cookie rules and by checking where a request comes from. Without `APP_URL`, that is compared with the address the app was opened at.
- [ ] **Should: ask for the password again** before showing card details, when the last sign-in was long ago. Today an unlocked, signed-in phone is enough.
- [ ] **Should: an admin rule that everyone, or every admin, must use two-factor codes.**
- [ ] **Should: refuse passwords known from leaks.** Needs a list on the server or an outside service, so it is a choice.
- [x] **Passkeys**, safer than codes against fake sign-in pages. Each use asks for a finger, face or PIN. Adding or removing one takes the password, the person is told, and a password reset removes them.

### Who sees what

- [x] Every read and change goes through one permission check per space. Someone outside gets the same answer as for something that does not exist.
- [x] Every change is written to a log the database refuses to change. It holds no amounts.
- [x] AI assistants see only the spaces chosen for them, and cannot reach cards, logins or settings.
- [ ] **Should: a second line of defence in the database** (row-level security by space), so one forgotten check cannot show another family's data.
- [ ] **Should: an outside security test** before it is offered to strangers. Our own tests only find what we thought of.

- [x] The key a phone uses to pass on bank messages can only add payments. It reads nothing, opens no other address, is stored as a hash, and is limited to 60 messages a minute. The messages themselves are not stored or logged.
- [x] Statements are opened in the browser. After an import, the original is kept encrypted, for the person who uploaded it only. Passwords of files are saved only if someone chooses that, encrypted as well. An Excel file made to fill the memory is stopped at 60 MB.
- [x] Bank mail is only asked for by people who connected their Gmail, with a Google client of their own and a permission to read only. The access is stored encrypted, and mails are neither stored nor logged. A protected CAS passes through the server, but never its password.
- [x] Keys for other programs are stored as a hash, work only in the chosen spaces, are limited to 120 requests a minute, and never reach cards, people, logins or settings. They can be removed at once.
- [x] Attached files are recognised by their content, only pictures and PDFs are taken, and browsers are told to run nothing in them. Pictures lose the place where they were taken before they leave the phone.
- [x] Text recognition runs in a container of its own without root or stored data, and is scanned like the app. It has no login, and its port is not open outside Docker. An optional file in the guide, under Security, also cuts it off from the internet.
- [x] Reading files with AI is off until an admin sets it up. Then a person can send the text or picture of a file to the model, after seeing it. The key is encrypted, addresses are checked, redirects are refused, and answers are checked like any file.
- [x] Nothing is kept on a device unless its owner turns that on. Then it is account names, balances and categories, **not encrypted by the app**, so it is as safe as the phone's own lock. Logging out deletes them.
- [x] Notifications on a device are off until its owner turns them on. They hold no amounts and are encrypted for that browser. Only the known services of browser makers are called, so nobody can point the server at another computer. Logging out ends them.

- [x] **Nobody reaches the data of someone else by changing a number** in an address or a request. Tests do this at every address there is, as a stranger, as an admin and as a family member who may only look, and compare the whole database before and after. Keys and assistants are held to their spaces the same way.
- [x] Of the login library, only the addresses the app uses answer.
- [x] Nonsense in any field gets a clear refusal, never a crash: hidden characters, impossible dates, huge numbers, broken or deeply nested requests, and small ones that unpack to large ones.
- [x] Who changed what, with old and new values, can be read by everyone in a space and changed by nobody.

### Floods

- [x] One visitor can ask 1,200 times a minute, and try 20 invite or reset links. An IPv6 network counts as one visitor.
- [x] More than 100 KB is only taken from someone who is logged in. Slow senders are cut off after 15 seconds for the headers and 2 minutes for the rest.
- [ ] **Must, if it is open to the internet: a service in front that filters large attacks**, or no open port at all. No app can do that, because the line is full before it. See Attacks in the guide.

### The server itself

- [x] The app runs without root and cannot change its own files. An optional file in the guide, under Security, also takes away every special right and makes the container read-only.
- [x] Errors and logs contain no amounts, names or keys.
- [x] **No known serious vulnerability with a fix in what ships**, checked with `npm audit` for libraries and [Grype](https://github.com/anchore/grype) for the image. The image no longer contains `npm`, which it never needed and which brought most of them. Four moderate ones are in a tool only developers use. Version 0.1.0 was published before this and does have some.
- [x] **Updates are proposed and checked by themselves.** Dependabot proposes new versions of libraries, base images and build steps every week, and waits 7 days with ordinary library updates, because harmful ones are usually found by then. Every Monday the code, a fresh image and the published one are scanned. A release with a serious, fixable vulnerability is refused.
- [ ] **Must: turn that on.** GitHub reads the schedule and Dependabot's settings only from the main branch, so both start with the merge. Security fixes outside the weekly round also need **Dependabot alerts** and **Dependabot security updates**, under Settings, Advanced Security.
- [ ] **Must: a new release when the scan of the published image fails**, and `docker compose pull` on the server at least once a month. The second one also renews Postgres. Nothing on a server updates itself, on purpose: a new version changes the database, so a person should make a backup first.
- [ ] **Should: signed images** with a list of their contents, so an installation can prove where an image came from.

## 2. Reliability

- [x] **Books always balance.** The database itself refuses a transaction whose sides do not add up to zero, and one that crosses spaces.
- [x] All or nothing: a change and its log entry are saved together or not at all.
- [x] Postgres writes to disk before it answers, and checks every page for damage (`fsync`, `data_checksums`, both on in the bundled one).
- [x] **Daily backups**, 7 daily and 4 weekly, optionally to S3-compatible storage, with alerts when one fails or is too old. A full restore runs in every test.
- [x] Updates of the database run once, under a lock. If one fails, the app does not start and says why.
- [x] An upgrade from 0.1.0 was compared before and after. Every answer was the same.
- [x] No endless waiting: a query stops after 60 seconds, a missing database gives an error after 10.
- [x] Clean stop: the app finishes what is running, closes its connections and ends. It used to hang until Docker killed it.
- [ ] **Must: a restore drill on the real server.** Restore the newest backup on another computer, with the real key. A backup nobody has restored is a hope.
- [ ] **Must: keep `APP_SECRET` and the backup key away from the server.** Without the first, saved cards are lost. Without the second, everything.
- [ ] **Should: lose less than a day.** If the disk dies, up to 24 hours are gone. Keeping Postgres' write-ahead log elsewhere (pgBackRest or WAL-G) brings that to minutes, with a second thing to look after. A backup every few hours is the simple step in between.
- [ ] **Should: someone hears about it when the server is down.** `/api/status` answers only when the database does. Point a monitor such as Uptime Kuma at it, from another computer.
- [ ] **Should: numbers for the operator**: slow queries, errors, disk space, age of the last backup.
- [ ] **Later: a second Postgres that takes over.** Worth it when an hour of downtime costs more than running two.

## 3. Speed

Measured with `npm run measure -w @richebutler/server`: 100,000 transactions in one space, which is about 27 a day for ten years, next to 500,000 in 1,000 other spaces. On an Apple laptop, usual time in milliseconds. A small home server takes several times longer.

| Screen                        | Before | Now   |
| ----------------------------- | ------ | ----- |
| Today                         | 225    | 17    |
| Accounts                      | 79     | 9     |
| Net worth                     | 79     | 7     |
| Transactions, first page      | 65     | 6     |
| Transactions, last page       | 161    | 9     |
| Search for one shop           | 154    | 12    |
| Search for a word nobody used | 139    | 0.5   |
| Search for a category         | 66     | 27    |
| Search for two letters        | 74     | 15    |
| Report of a year              | 37     | 38    |
| Add an expense                | 1      | 1     |
| Export of all 100,000 as CSV  | 31,263 | 1,169 |

- [x] Balances come from one index that holds the amounts. The transactions list reads one page from an index in its own order.
- [x] The app's files are sent compressed: 217 KB instead of 737 KB for the largest one. Personal data is not, on purpose.
- [x] Search looks up accounts and categories first, and finds texts with an index (`pg_trgm` and `btree_gin`, both part of Postgres) that starts with the space. It took 17 MB for 600,000 transactions, and saving is as fast as before. On a database server that does not allow these extensions, the app starts and searches without the index.
- [ ] **Later: stream the export.** It is built in memory, which is fine up to a few hundred thousand rows.

### Cache and Redis

- [ ] **Later, not now.** The slow screens were slow because of how they asked, and a cache would have hidden that. The everyday ones now take under 20 milliseconds, and search stays under 30.

A cache in front of money has a price: after every change, each balance, budget, report and net worth of everyone in that space has to be forgotten at the right moment. Miss one, and someone sees a wrong balance. It is also one more service that can fail, holds personal data and needs a password and a backup plan.

Add Redis when one of these is true:

1. **The app runs on more than one server.** Then the counters that limit visitors, guesses and AI assistants, which are kept in memory today, have to be shared.
2. **Reading sessions is a measurable part of the load**, from about a few hundred requests a second.
3. **A screen stays above 200 milliseconds** on the real server after its query was fixed.

When it comes:

- [ ] Off by default, switched on with `REDIS_URL`. A family server must never need it.
- [ ] Only for what can be lost: limits, sessions, results of slow reports. Never the only place something is kept, and never a balance someone acts on.
- [ ] Keys contain the space and a number that goes up with every change in it. Old results are then never asked for again, so nothing has to be deleted at the right moment.
- [ ] If Redis is down, the app is slower, not broken.

## 4. Scale

### Ids

- [x] **UUID version 7** for every new row, made by the app. Ids sort by time, so new rows land next to each other.

Measured with the same data, only the ids differ: filling 600,000 transactions took 4.6 instead of 6.2 seconds, and the indexes of the entries took 57 instead of 71 MB before amounts were added to one of them. Most screens were up to a quarter faster, search was slower in that run. That is a good step, but small next to asking the right question, see above. The gap grows once the indexes no longer fit in memory.

- Old rows keep their ids. Both kinds live in the same columns, so nothing had to be converted.
- Not a home-made format: version 7 is a standard (RFC 9562), 122 bits are enough to never collide, and every tool knows it. A custom id with the shard inside would tie a row to a machine forever and make moving a space between machines hard.

### Sharding

An id does not make data shardable. What does is one column that every query already has. Here that is the **space**: a person's private space or a family.

- [x] Every table with money carries `space_id`, or hangs on a row that does.
- [x] The database refuses an entry whose account belongs to another space.
- [ ] **Later: put `space_id` first in the primary keys** of the money tables, and add it to the few that only point to a parent: entries of holdings and goals, payments of bills, rows of imports, shares of a split. Tools such as Citus need that.
- [ ] **Later: decide what crosses shards.** Three things do today: money moved between two spaces, expenses paid for a family, and splits, which write into everyone's private books in one transaction. On two machines that needs a queue with retries instead.
- [ ] **Later: keep people, logins, invites and connections in one shared place.**

### In which order to grow

| Up to about        | What to do                                                                            |
| ------------------ | ------------------------------------------------------------------------------------- |
| 1,000 people       | One server, as it is                                                                  |
| 10,000 people      | More memory, and Postgres on its own machine                                          |
| 50,000 people      | Several app servers behind a load balancer, with Redis, and PgBouncer for connections |
| 100,000 people     | A copy of Postgres that answers reports and exports                                   |
| More, or terabytes | Split the entries by year, then shard by space                                        |

These steps are estimates from the measurements above, not tested. Measure again before each one.

Before a second app server can run:

- [x] Updates, backups, reminders and emails each take a lock in the database, so two servers never do the same one.
- [ ] **Must before that: shared limits** for visitors, guesses and AI assistants, see Redis.

## Before it goes out

1. Every **must** above is done, or someone decided in writing why not.
2. Run `npm run lint`, `npm run test` and `npm run build`.
3. Build the image, upgrade a copy of the last release with it, and compare.
4. Make a backup of the real server, and restore it somewhere else.
5. The owner says it is enough.
