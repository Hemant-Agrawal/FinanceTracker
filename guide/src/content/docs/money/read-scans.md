---
title: 'Read scans, photos and receipts'
description: 'Read scanned statements and photos of receipts on your own server, without AI from outside.'
---

:::note
Needs version 0.3.0 or newer.
:::

A scan is only a picture of a statement. An optional part of RicheButler finds the text in it, **on your own server**. Nothing is sent out, and it needs no key.

## Read a statement

1. Open **Transactions**, then **Import**, and choose the account.
2. Choose a scanned PDF, or a photo of a statement. One page takes from a few seconds to a minute.
3. Check the rows and import them, like [any other statement](../import-statements/). You can undo it the same way.

If the statement shows a balance on every line, the amounts are checked against it, and days that do not fit are named. Without balances, as on most card statements, compare every amount yourself.

Names can be misspelled. You can correct them after the import.

### A good photo

- Hold the phone straight above the page, with the whole page in the picture.
- Use even light, without the shadow of your hand.
- Take one photo for each page, and import them one after the other.

:::caution
This was tested with made-up statements, and photos that were tilted, blurred and darkened on purpose. Real paper may be read less well. A CSV, Excel or normal PDF from your bank is always better.
:::

## Read a receipt

1. Choose **Add**, then **Spent**, then **Upload a bill**, or **Scan a bill** to take a photo with your phone. The window for splitting has the same.
2. Take a photo, or choose one. A PDF works too.
3. Check the **amount**, the shop and the day. Choose the category, and save.

The app looks for what was really paid, not the sum before a discount, the cash you gave or the change. If it cannot find the shop or the day, it says so. The photo is kept with the expense, unless you take it out before you save. When you split one, it is not kept.

You can also split the expense or give it to your family, like any other. When the same payment comes with a bank statement later, it is recognised.

Flat, evenly lit receipts work best. Faded or crumpled ones may not. Amounts are read as rupees.

## Is it running?

It starts together with the app, unless you turned it off or installed before it was included. You need a 64-bit system and about 1 GB of free memory. The download is about 200 MB.

Under **Settings**, **Reading files**, you see whether **Text recognition** is running. If it is not, look for the part `richebutler-machine-learning` in your `docker-compose.yml`, add it from the [install page](../../start/install/) if it is missing, and run `docker compose up -d`. In an older file with `profiles: [ml]`, add `ml` to the line `COMPOSE_PROFILES` in `.env` instead.

### Turn it off

Delete the part `richebutler-machine-learning` from `docker-compose.yml`, and run:

```bash
docker compose up -d --remove-orphans
```

Everything else works without it.

### On a stronger computer

A small server can leave this work to another computer in your network. On that computer, run:

```bash
docker run -d --restart unless-stopped --name richebutler-ml -p 3003:3003 ghcr.io/hemant-agrawal/richebutler-ml:latest
```

On your server, [turn it off](#turn-it-off), and set the address in `.env`:

```ini
ML_URL=http://192.168.1.20:3003
```

:::danger
It has no login. Anyone who reaches the port can use it, and pictures travel there unencrypted. Use it only in a network you trust, and never open the port to the internet.
:::

## How it works

The idea comes from [Immich](https://immich.app): a separate container that only does this one thing. It uses the open [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) models through [RapidOCR](https://github.com/RapidAI/RapidOCR), which find words and where they stand. The rest is the app's own reader, the same as for a normal PDF. It does not guess what is missing, as a chat model might.

The container sends nothing out, stores nothing and logs no content. To make sure, you can [cut it off from the internet](../../server/security/#lock-it-down-further).
