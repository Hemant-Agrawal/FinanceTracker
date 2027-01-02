# Changelog

What people notice in each version. The release takes its notes from here, and the app shows them to admins when an update is out. New changes go under **Unreleased**, which gets its number with the release.

## Unreleased

### Changed

- **Shorter settings menu on phones:** the settings are in groups that open one at a time, so there is little to scroll.

## 0.3.12

### New

- **See what an import changes before it is saved:** funds and shares are listed as new, changed or unchanged, with the number before and after. A bank statement shows the balance before and after, and a file of Wallet what goes into each account.
- **A statement can create its account:** when the bank account or card is not in the app yet, it is made together with the rows, with the balance printed on the statement. Undoing the import removes it again.

### Changed

- **Add and Import:** Investments has two buttons now. Add is for one investment typed by hand, Import for files and brokers.
- **Investment statements from your mail always wait under To check.** Until now, one that only carried on what you had was imported by itself. Single payments from bank mail and messages come in as before.
- **Investments by category:** one row each for mutual funds, stocks, deposits, property, gold and so on, with what you put in, the yearly return (XIRR), the absolute return and what it is worth. It opens to show every investment with its fund house or bank, broker or account, and quantity.
- **Yearly return for more:** gold, property, deposits and the like get an XIRR too, once their first value is what you paid on that day.
- **Investments need no account any more:** import a CAS, trades or a demat statement, connect a broker, or add a stock or SIP, and the app makes what it needs. Accounts you added yourself stay as they are.
- **Accounts:** the row **Others** now shows your investments by category, such as mutual funds, stocks, deposits and gold, each with its total.
- **Smoother to use:** pages, dialogs and their steps slide in part by part, and the groups in the menu open softly. Grey shapes show where something is still loading. Buttons answer to a click or touch with a circle that spreads from it. All movement stays off when your device asks for less.
- **Always a way back:** every page except Home has a Back button at the top, and beside it the path to where you are, such as Wealth, Investments, Brokers. Each page in the path opens with a click.

## 0.3.11

### New

- **Brokers:** read your shares and what you paid from Zerodha, Upstox, Groww or INDmoney, without a file. You allow each update, and see what would change before it is saved. Tested only with made-up answers so far, so compare the first update with your broker's app.
- **Mobile app:** the app for Android and iOS has its own version now, and [its own list of what is new](https://github.com/Hemant-Agrawal/RicheButler/blob/master/apps/mobile/CHANGELOG.md). It opens most of the website, from budgets, bills and goals to investments, splitting and family.
- **A second address for home:** the app for Android and iOS can go straight to your server in your home network, and use its usual address everywhere else. It switches by itself, and needs neither your location nor the name of your Wi-Fi. Set it under **Home network** in the menu of the app. See [HTTPS and a domain](https://hemant-agrawal.github.io/RicheButler/docs/server/https/).
- **Get the app** under **Settings** downloads the app for Android, and shows how to add the website to the home screen of an iPhone. The app has its own version, apart from that of the server.
- **Email is set up in the app:** an admin enters the mail server under **Email and status**, instead of editing files on the server. A test email is sent before anything is saved, and changes count without a restart. `SMTP_URL` still works until you save something there.
- **Email templates:** an admin can write own words for invites, password resets and payment reminders, also in another language, with a preview while typing.
- **Balance from bank messages:** when a text message of your bank names what is left in the account, the app compares it and says so when a payment may be missing.

### Fixed

- **First start:** the app no longer stops and starts again when its new database takes a moment longer. This is in the new `docker-compose.yml`. A server that already runs does not need it.

## 0.3.10

### New

- **Bank mail:** connect your Gmail, and payments are read from the emails of your bank. One that also came as a text message counts once. Mail with an unconfirmed sender, second mails and unusually large payments wait for your approval.
- **CAS from your mail:** statements of CAMS, KFintech, NSDL and CDSL are found in Gmail. With the password remembered, they are read by themselves, and wait for you when something does not fit.
- **Statements are kept:** the original of every file you import, from bank and card statements to CAS, EPF and trade files, is kept encrypted on your server. Until now, files stayed in your browser and were not kept. Open it again under **Statements**, next to the import, or from a transaction. Only you see your files.
- **Passwords of files:** let the app remember a password, or write down a hint. Saved passwords are tried by themselves on the next protected file.
- **The app finds out what a file is:** choose any statement under **Import**. The bank, the account and the kind of statement are recognised, and the app asks when it is not sure.
- **App for Android and iOS:** a first version with login, Today, accounts, and transactions with search and filters. It is not in the app stores yet. To build it yourself, see `apps/mobile`.
- **Protection against floods and guessing:** the server refuses a visitor who asks more than 1,200 times a minute, and takes in large files only from people who are logged in. After 50 wrong passwords in an hour for one login, from anywhere, new devices have to wait, and its owner is told. The guide says how to [protect a server on the internet](https://hemant-agrawal.github.io/RicheButler/docs/server/attacks/).

### Changed

- **On phones,** your picture stands at the bottom right instead of **Menu**, and opens the same menu, now with your profile and **Log out** in it. The search and filters of a list stay at the top while you scroll.

### Fixed

- **Bank messages:** more payments are found, such as UPI from SBI and Union Bank and cards of IDFC FIRST. Card payments of HDFC get their right day, and those of Axis and ICICI the right name.
- **CAS from CDSL:** several demat accounts in one statement are kept apart, funds show their units and cost, and less than one unit is read too.
- **CAS from CAMS and KFintech:** funds are read when their price stands on a line of its own, or when their ISIN is broken in two.
- **PDF statements:** card payments beside a side panel are no longer missed, and an account that starts next to a limit no longer shows a false warning.
- **EPF passbook:** money moved from an earlier employer is counted, instead of stopping the import.

## 0.3.9

### New

- **Forgot password?** sends a link by email, when email is set up on the server.
- **Invites and reset links** can be sent by email from **User management**. Without email, you copy the link as before.

### Changed

- **Light mode is softer:** a calm blue-grey instead of bright white, on every page.
- **Transactions:** only the amount is coloured, not the whole row.
- Setting a new password with a reset link ends all other reset links for that login.

## 0.3.8

### New

- **New versions:** admins get one notification for each, under the bell and on their phone. Turn it off under **Settings**, **Notifications**. **Check for updates** under **About** looks at once.

## 0.3.7

### New

- **Profile:** add a picture, change your name, choose your country, and see your totals in a second currency.
- **Calendar:** a week view, the net result of each time, milestones such as a paid off loan or a new home, and what is coming up.
- **Bills:** scan or upload one while splitting too, read by your own server.
- **Splitting:** type 100+200 or 500−120, and it is worked out.
- **About** under **Settings** shows which version runs, what is new in it, and where to find the guide, the source code and the licence.

### Changed

- Theme and language moved to the top of every page. The button that hides amounts stands beside your net worth.
- **People** in the list of transactions shows only the others.

## 0.3.6

### New

- **A new look:** pages use the whole width, the menu has groups, and settings have a menu of their own.
- **Transactions:** filters as in a shop, colours for money in, out and moved, faces of everyone it concerns, and **Repeat** for doing the same again.
- **Accounts:** cards and loans beside your accounts, a Cash account for everyone, and a page for each account with search, dates and its history.
- **Cards:** each payment shows its cashback or points. Enter the yearly fee and what the bank gives for enough spending, and see how much is missing.
- **Splitting:** a window of its own, with shares by amount, percentage, parts or adjustment. See who owes what at a glance, and open a page for each friend.
- **Investments and loans:** one list with search and charts, and a page for each one, with upcoming SIPs and EMIs, tax on selling, what paying extra saves, and its history.
- **EMIs and prepayments:** record a prepayment on the page of a loan, and mark any payment as an EMI or a prepayment. EMIs paid through a bill show with their loan by themselves.
- **Charts** of what you own go from one day to everything.
- **Commas while you type** an amount, as each currency has them.
- **Notifications** open in a small window under the bell, where each can be marked as read or unread.
- **Categories** can have an icon, and are found by typing.
- **History** can be searched and filtered. What was done to the server is in an audit log for admins.
- **Update notice:** admins see when a newer version is out, and what changed. Turn it off with `FEATURE_UPDATE_CHECK=0`.

### Changed

- A payment for several categories shows their pictures on top of each other.
- Splitting groups no longer show as accounts. What friends owe you still counts in your net worth.
- Addresses show names, such as `/accounts/hdfc-savings`. Old links still work.

## 0.3.5

- Settings are named as in other self-hosted apps, such as `DB_PASSWORD`, and every file uses the name RicheButler.

## 0.3.4

- Install with one command, and open the app from any device at home.

## 0.3.3

- Set up the first admin without a code, and turn features on or off in the settings file.

## 0.3.2

- History, family handover, bank check and loans.
