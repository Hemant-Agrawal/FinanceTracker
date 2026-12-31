---
title: 'Questions and answers'
description: 'Short answers to what people ask first.'
---

## Is it free?

Yes, all of it, under the [AGPL-3.0 licence](https://github.com/Hemant-Agrawal/RicheButler/blob/master/LICENSE). There is no paid version. You only need a computer to run it on.

## What computer do I need?

A normal PC or a Raspberry Pi with a 64-bit system, that is on when you want to use the app. A family needs very little of it.

## Can I use it without a server?

You can run it on your own computer with Docker, and open it only there. Then it is not on your phone, and reminders come only while the computer is on.

## Is there an online version?

No. The idea is that your money data stays with you.

## Can it connect to my bank?

Not directly. Import a [statement](../../money/import-statements/), let your phone pass on [bank messages](../../money/bank-messages/), or let the app read your [bank's emails](../../money/bank-mail/). That way nobody needs your bank login.

## Can it pay bills or buy funds?

No. It never moves money.

## Does it work outside India?

It would run, but it is made for India: totals are in rupees, the financial year starts in April, and it reads Indian documents. [Accounts in other currencies](../../money/currencies/) work.

## Can the admin see my money?

Not in the app. But whoever runs the server can read its database. See [Security](../../server/security/).

## Can my family see everything?

Only what is in a [family space](../../together/family-spaces/). Your private space is yours alone.

## Do friends need a login to split?

No, a name is enough. See [Splitting](../../together/splitting/).

## Do I need AI?

No. [Assistants](../../assistants/connect/) are optional, and nothing is sent to one until you connect it. The same goes for [reading files with AI](../../money/read-with-ai/).

## Can I move from another app?

From Wallet by BudgetBakers, with [all accounts at once](../../money/import-wallet/). For others: if it can export transactions as CSV, you can [import](../../money/import-statements/) them account by account. The columns can be matched by hand.

## Is there an API?

Yes, see [Use the API](../../server/api/).

## Which languages does it have?

English, हिन्दी, Deutsch, Español and Français. Choose one at the top of every page, or under **Settings**, **Profile**, or use the links at the bottom of the sign-in page. Each device can have its own. Emails and notifications on a phone stay in English. The categories you start with are translated, but files you export and AI assistants use their English names. Your own categories keep the name you gave them. The texts are new, so [tell us](https://github.com/Hemant-Agrawal/RicheButler/issues) what sounds wrong.

## Can I get my data out?

Yes, as CSV or JSON. See [Your data as a file](../../money/export/).

## Why does it say financetracker in some places?

That was the app's name until version 0.1.0. New installs no longer use it. Older ones keep it for their Docker files, database and older backups, so that existing data is found.
