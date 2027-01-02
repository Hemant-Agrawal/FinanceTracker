---
title: 'Import statements'
description: 'Bring in bank and card statements as CSV, Excel or PDF, and check them before anything is saved.'
---

Download a statement from your bank or card. Then open **Transactions** and choose **Import**.

:::tip[Which file?]
If your bank offers several kinds, take CSV or Excel. A PDF is made for reading, so check its rows with more care.
:::

## Step by step

1. **Choose the file.** If a PDF has a password, the app tries the ones you saved, and asks if none fits.
2. **Check the account.** With several accounts, the app finds the right one from the bank and the last digits in the file. When it is not sure, it asks you. You can also choose the account yourself first.
   If the account is not in the app yet, choose **Create a new account**. It is made together with the rows, with the balance printed on the statement. If none is printed, you can type it.
3. **Check the rows.** The app shows what is new, what you already had, what it is not sure about, and the balance before and after.
4. **Import.** Afterwards you can still undo the whole file under **Past imports**. An account that was made for it goes too, unless you use it by now.

A CAS, a demat statement, an EPF passbook or an NPS statement can be chosen here too. The app recognises it and opens the right page.

The file is opened in your browser. After the import, the original is [kept on your server](../kept-statements/). Coming from another app? See [Move from Wallet by BudgetBakers](../import-wallet/).

## What the app checks

- **No doubles.** Rows that came in before are recognised, so files may overlap.
- **Already written down?** A row that looks like a transaction you have, with the same amount within three days, is offered as the same one.
- **Balance.** If the file has a balance column, the result is compared with it. For a PDF, days that do not fit are named.
- **Categories** come from your [rules](../../money/review-and-rules/) and earlier choices. Unsure ones wait under **To check**.

## When rows look wrong

Open **Columns**. There you can say which column is which, how dates are written, and whether spending has a minus sign or its own column. The app remembers this for the account.

## What does not work

- Scanned PDFs and photos, because they are only pictures. An admin can add [text recognition](../read-scans/) for them
- Excel files with a password. Save them without one first

:::caution
PDF statements were tested with made-up files in the usual layouts. If yours is not read right, [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues) with all names, numbers and amounts replaced.
:::

To try it without your own data, use this made-up [sample statement](https://github.com/Hemant-Agrawal/RicheButler/blob/master/apps/server/dev/sample-statement.csv).
