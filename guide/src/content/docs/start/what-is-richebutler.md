---
title: 'What is RicheButler?'
description: 'What the app does, what it leaves out, and who it is for.'
---

RicheButler is a web app for your money that you run yourself. You open it in a browser, on a computer or a phone. Your data stays in a database on your own server.

## What it does

- **Everyday money:** accounts, cash and cards, with statements from CSV, Excel and PDF, or payments passed on from your bank's text messages.
- **Planning:** bills, SIPs, budgets and goals, and a calendar that shows whether there will be enough.
- **Everything you own:** mutual funds, shares, FD, PPF, EPF, NPS, gold, property and loans, added up to your net worth.
- **Cards:** card and bank details kept encrypted, and a comparison of which card gives the most back.
- **Together:** family spaces with roles, and splitting with friends who need no login.
- **AI assistants:** ask Claude about your money, with limits you choose.

## What it does not do

- **It never moves money.** Marking a bill as paid only writes it down.
- **It does not log in to your bank.** You bring a statement, or your phone passes on messages.
- **It gives no investment or tax advice,** and makes no tax reports.
- **It is in no app store.** You can [add the website to the home screen](../../phone/install-on-phone/). An [app for Android](../../phone/get-the-app/) is on its way.

## An early version

:::caution
The readers for PDF statements, CAS files, EPF and NPS documents and bank messages were tested with made-up files only. Yours may not be read right the first time. You see everything before it is saved, so compare it.
:::

If something is not read right, [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues) with all names, numbers and amounts replaced. That helps most right now.

## Who can see what

- Other people on the server see nothing of your private money.
- Admins manage logins and backups. The app never shows them anyone's money.
- Whoever runs the server can read its database directly. That should be you, or someone you trust. See [Security](../../server/security/).

RicheButler is free software under the [AGPL-3.0 licence](https://github.com/Hemant-Agrawal/RicheButler/blob/master/LICENSE). Until version 0.1.0 it was called FinanceTracker.
