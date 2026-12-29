---
title: 'Read scans and photos'
description: 'Read a scanned statement or a photo of one on your own server, without AI from outside.'
---

:::note[Next version]
This comes with the version after 0.2.0.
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

## Not yet

Receipts are not read this way yet. For them, an admin can set up [AI](../read-with-ai/).

## Add it to your server

You need a 64-bit system and about 1 GB of free memory. The download is about 200 MB.

1. In `.env`, add `ml` to this line:

   ```ini
   COMPOSE_PROFILES=bundled-db,ml
   ```

   With your own Postgres, the line is `COMPOSE_PROFILES=ml`.

2. If your `compose.yaml` is from version 0.2.0 or older, [get the new one](../../server/update/) first.
3. Start it:

   ```bash
   docker compose up -d
   ```

Under **Server admin**, **Server**, you see whether **Text recognition** is running. To remove it, take `ml` out again and run `docker compose up -d --remove-orphans`.

### On a stronger computer

A small server can leave this work to another computer in your network. On that computer, run:

```bash
docker run -d --restart unless-stopped --name richebutler-ml -p 3003:3003 ghcr.io/hemant-agrawal/richebutler-ml:latest
```

On your server, leave `ml` out of `COMPOSE_PROFILES`, and set the address in `.env`:

```ini
ML_URL=http://192.168.1.20:3003
```

:::danger
It has no login. Anyone who reaches the port can use it, and pictures travel there unencrypted. Use it only in a network you trust, and never open the port to the internet.
:::

## How it works

The idea comes from [Immich](https://immich.app): a separate container that only does this one thing. It uses the open [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) models through [RapidOCR](https://github.com/RapidAI/RapidOCR), which find words and where they stand. The rest is the app's own reader, the same as for a normal PDF. It does not guess what is missing, as a chat model might.

The container cannot reach the internet, stores nothing and logs no content.
