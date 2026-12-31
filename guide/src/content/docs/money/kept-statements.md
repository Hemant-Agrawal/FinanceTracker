---
title: 'Kept statements'
description: 'Open the original of every imported file again, and save the passwords that open them.'
---

The original of every file you import is kept on your server, exactly as it came. That covers bank and card statements, CAS, demat statements, trade files, EPF passbooks, NPS statements and the file from Wallet.

## Find one again

- **Statements** in the menu lists them all. Filter by account when there are many.
- On the page of an **account**, you see its newest ones.
- In an imported **transaction**, **From this statement** opens the file it came from.
- Past imports have a button for their file.

Files you imported before this version were not kept. Choose one again under **Import** and then **Keep the original file**. No transaction is added twice.

## Who can see them

Only you, also when the account is in a family space. Others there see the transactions, not your file. A CAS shows your PAN and everything you own, so this is not a setting.

- Files are encrypted with a key made from your `APP_SECRET`. The person who runs the server has that key.
- A PDF with a password keeps it. You need the password to open it.
- They are part of your [backups](../../server/backups/).
- A file can have up to 15 MB, and all of yours together 2 GB.

## Delete one

Choose the bin next to it under **Statements**. Its transactions stay. If you undo an import, its file goes too, unless another import still needs it. Older backups keep a deleted file until they are removed.

## Passwords of files

When a file asks for its password, tick **Remember the password**. From then on, saved passwords are tried by themselves on every protected file.

You can also add one under **Statements**. If you would rather not save the password, write down a **hint**, such as "first four letters of my name, then day and month of birth". The hint shows whenever a file asks for its password.

:::caution
The password of a CAS is often your PAN. Passwords and hints are encrypted like your cards, and only you see them, but save one only if you trust the person who runs the server.
:::
