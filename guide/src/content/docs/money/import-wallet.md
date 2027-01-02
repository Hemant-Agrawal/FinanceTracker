---
title: 'Move from Wallet by BudgetBakers'
description: 'Bring all accounts, categories and transfers of the Wallet app into RicheButler, from one file.'
---

:::note
Needs version 0.3.0 or newer.
:::

One export of Wallet holds all your accounts. RicheButler reads it in one go, and you decide where each account and category goes.

## 1. Export from Wallet

In Wallet, open the list of records, take away all filters, and export them as **CSV** or **Excel**. Wallet may ask for its paid plan for this.

Set the language of Wallet to English if the file is not accepted.

## 2. Open it here

1. Open **Transactions**, then **Import**, and choose **Wallet by BudgetBakers**.
2. Choose the file. If you share a space with your family, choose the space first.

## 3. Choose the accounts

For each account of Wallet, choose one of these:

- **New account.** Check its name, kind and balance. The balance is only all rows added up, because the file does not say what the account started with. Enter what is really in it today.
- **An account you have.** Its balance today stays as it is. Rows from after the day you entered that balance are added on top.
- **Leave out.** Its rows are not imported.

An account in another currency needs an account in the same currency.

## 4. Choose the categories

Categories that fit are already chosen. For the others you can take a new category with the name from Wallet, or one you have.

## 5. Check and import

Choose **Check what is new**. You see how many transactions go into each account, which categories are new, and which ones look like something you already have. Those are left out unless you tick them.

Then choose **Import**.

## Good to know

- **Transfers** between two accounts arrive as one **Moved** transaction. When the other side is not in the file, it goes to your list **To check**.
- **Labels** are not kept, because this app has none. Budgets, goals and planned payments are not in the file.
- **Again later?** You can import a newer export. What came in before is not added twice.
- **Bank statements** can follow. Payments that are already there are recognised, also when the day differs a little.

## Undo

Open **Transactions**, then **Import**. Under **Past imports**, choose **Undo**. All its transactions go, balances are as before, and accounts and categories made for it are removed, unless you use them by now.

:::caution
This was built from descriptions of the format and tested with made-up files. Compare a few balances after the import. If something is not right, undo it and [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues), without real names or amounts.
:::
