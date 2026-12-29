---
title: 'Use the API'
description: 'Read your data from a script or another program, or write down transactions.'
---

For your own scripts, a spreadsheet or home automation. To ask Claude about your money, see [AI assistants](../../assistants/connect/) instead.

## Make a key

1. Open **Settings**, then **API keys**, and choose **New key**.
2. Name the program. Choose whether it may only read, or also change transactions, and in which spaces.
3. Copy the key. It is shown only once.

Every request sends the key in the `Authorization` header:

```bash
curl -H "Authorization: Bearer rb_..." https://money.example.com/api/v1/accounts
```

## What it can do

`/api/v1/openapi.json` on your server lists every address and field, in the OpenAPI format that many tools can read. Among them: accounts, categories, transactions, tags, files, budgets, bills, goals, investments, net worth, and added up numbers for reports.

```bash
curl -X POST https://money.example.com/api/v1/transactions \
  -H "Authorization: Bearer rb_..." -H "Content-Type: application/json" \
  -d '{"type":"expense","accountId":"...","amount":45000,"category":"Eating out","date":"2026-12-20","description":"Lunch","tags":["Work"]}'
```

- **Amounts are whole paise,** so `45000` is ₹450.
- **Send an `id`** of your own, a UUID, and sending the same request twice adds it once.
- Problems come with a `message` that says what is wrong.
- Up to 120 requests a minute for each key.

## Good to know

- A key acts as you. Changes happen at once, without asking first, and are marked in the log.
- It never reaches cards, people, logins or settings.
- Remove a key under **API keys** when you no longer need it. It stops working at once.
- An admin can turn all of this off under [Features](../people-and-features/).
