# Changelog

What people notice in each version. The release takes its notes from here, and the app shows them to admins when an update is out. New changes go under **Unreleased**, which gets its number with the release.

## Unreleased

### New

- **Brokers:** read your shares and what you paid from Zerodha, Upstox, Groww or INDmoney, without a file. You allow each update, and see what would change before it is saved. Tested only with made-up answers so far, so compare the first update with your broker's app.
- **Mobile app:** your picture at the bottom right now opens more of the website:
  - **Budgets**, to see, set and remove them.
  - **Bills and SIPs**, to add them and to mark them as paid, also from Home.
  - **Calendar**, with what is coming, whether it is enough, and **Can I afford it?**
  - **Goals**, to save for them alone or together.
  - **Net worth**, with what you own and owe and a line over time. The net worth on Home leads there too.
  - **Investments**, with what was gained and what it is made of. Add deposits, property, gold and more, enter trades and prices of stocks, and see the tax of a sale.
  - **Loans**, with the EMIs to come and what paying extra saves. The details of a transaction can say that it paid a loan.
  - **Accounts**, to add them, also in another currency, count your cash, and check a balance against the bank.
  - **Cards and bank details**, kept encrypted on your server. They show for half a minute when you ask, and you can share them and see who looked.
  - **Card bills, goals and rewards:** what is on the last and next bill, how far the goals for the yearly fee or lounge visits are, and what each payment gives back. **Which card should I use?** compares your cards.
  - **Splitting**, to split expenses in groups or with friends, equally or in any other way, see who owes what, and settle up. A transaction that is there already can be split too, or counted for your family.
  - **Family and friends**, to make a family space, invite people or join with a link, decide what each of them may do, and connect with others. Invitations also show on the first page.
  - **Family handover**, to write down where the papers are and whom to call, and to choose who may ask for it. When someone asks, the first page says so, and one tap says no.
  - **Reports**, by month, financial year or calendar year: where the money went, where it came from, and what changed. A tap shows the transactions behind a number.
  - **Custom dashboards**, the same ones as on the website, with numbers, charts, tables and notes. You can start from an example, and add, change and move cards.
  - **Bank check**, for fees, double payments, dearer subscriptions and interest that is too low.
  - **To check**, for payments from statements and bank messages that the app was not sure about. Home and the list of transactions say how many there are.
  - **Statements**, with the original files you imported and the passwords that open them.
  - **Import a statement** of your bank or card, as PDF, CSV or Excel, or as a photo when your server can read those. Files are read on the phone, and you check every row before it is saved. An import can be undone.
  - **Import investments:** the CAS of CAMS, KFintech, NSDL and CDSL, EPF passbooks, NPS statements, and trades of your broker as CSV or Excel. The app finds out what a file is, and says what would change before it is saved.
  - **Brokers:** connect Zerodha, Upstox, Groww or INDmoney, log in at your broker inside the app, and see what would change before it is saved.
  - **Bank mail:** connect your Gmail from the phone. Investment statements that arrive there are read while the app is open, and wait under To check when they do not fit.
  - **Wallet by BudgetBakers:** bring in all accounts, categories and transfers from its file.
  - **Scan a bill** while you add an expense, and amount, day and shop are filled in.
  - **Photos and PDFs** of a transaction, from the camera, your photos or your files. Where a photo was taken is not sent along.
  - **Categories, tags and rules**, to add, rename and hide them, and to say what always goes into the same category.
  - **Bank messages**, to set up a phone that passes on what your bank writes for each payment.
  - **Profile, login and security:** your name and picture, your password, two-factor codes, and where else you are logged in. Someone with a password from an admin can choose their own in the app.
  - **Notifications and history**, with what you are told and when, and who changed what. Accounts, investments and transactions also show their own history.
  - **AI assistants and API keys**, to connect them, and to approve or turn down what an assistant wants to change.
  - **Your data**, to take all of it along as CSV or JSON.
  - What the server says now comes in the language of the app.
- **A second address for home:** the app for Android and iOS can go straight to your server in your home network, and use its usual address everywhere else. It switches by itself, and needs neither your location nor the name of your Wi-Fi. Set it under **Home network** in the menu of the app. See [HTTPS and a domain](https://hemant-agrawal.github.io/RicheButler/docs/server/https/).
- **Get the app** under **Settings** downloads the app for Android, and shows how to add the website to the home screen of an iPhone. The app has its own version, apart from that of the server.
- **Email is set up in the app:** an admin enters the mail server under **Email and status**, instead of editing files on the server. A test email is sent before anything is saved, and changes count without a restart. `SMTP_URL` still works until you save something there.
- **Email templates:** an admin can write own words for invites, password resets and payment reminders, also in another language, with a preview while typing.
- **Balance from bank messages:** when a text message of your bank names what is left in the account, the app compares it and says so when a payment may be missing.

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
