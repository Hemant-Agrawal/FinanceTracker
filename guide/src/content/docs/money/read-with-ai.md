---
title: 'Read files with AI'
description: 'Let an AI model read scans, photos, receipts and unusual PDFs. Off until an admin sets it up.'
---

:::note[Next version]
This comes with the version after 0.2.0.
:::

The app reads most statements without AI, and [scans and photos](../read-scans/) too, once text recognition was added. A model can help with what is left: a receipt, or an unusual layout.

It is **off** until an admin sets it up, with an own API key or a model on an own computer.

## Read a file

1. Open **Transactions**, then **Import**, and choose the account.
2. Choose a photo, or a PDF. If the app cannot read the PDF by itself, choose **Read it with AI**.
3. **Look at what is sent.** For a PDF you see its text and can delete parts of it, such as your name and address.
4. Choose **Send and read**. A long statement goes in parts and can take a few minutes.
5. Check the rows and import them, like [any other statement](../import-statements/). You can undo it the same way.

A receipt becomes one transaction, with the total.

:::caution
AI can miss a line or misread an amount. Compare the number of rows and some amounts with the file. The app warns about amounts that are not in the text.
:::

## What is sent

|                 | Sent                                                             | Not sent                    |
| --------------- | ---------------------------------------------------------------- | --------------------------- |
| **PDF**         | Its text. PAN, email addresses and long numbers are hidden first | The file and its password   |
| **Scan, photo** | The picture, with everything on it                               | Where and when it was taken |

It goes through your server to the model, only when you choose it. Your server does not store it. The screen names the computer it goes to. With an online service, that company's rules decide what happens to it there.

Hiding works by shape, so look at the text yourself. Names and addresses are not hidden.

## Set it up

For admins: open **Server admin**, then **Server**, and find **AI for reading files**. **Try and save** sends one made-up line first, so you know at once if it works.

### Claude

Create an API key in the [Claude Console](https://platform.claude.com), and enter it. Each file costs a little there. The suggested model is `claude-opus-5-6`. Anthropic keeps what is sent to this model for 30 days. Other models, such as `claude-haiku-5-5`, cost less and miss more.

### A model on your own computer

Then nothing leaves your network. You need a program that answers like OpenAI, such as [Ollama](https://ollama.com) or LM Studio.

| Where it runs                   | Address                                |
| ------------------------------- | -------------------------------------- |
| On the same computer as the app | `http://host.docker.internal:11434/v1` |
| On another one in your network  | `http://192.168.1.20:11434/v1`         |

The program must accept connections from other computers. For Ollama, set `OLLAMA_HOST=0.0.0.0`, and make sure the port is not open to the internet. For photos, choose a model that can see pictures.

Small models make more mistakes than large ones.

### Another service

Any service with an address that answers like OpenAI works, with its own key. Outside your network it must start with `https`.

## Good to know

- The key is stored encrypted, and only ever sent to the address it was entered for.
- Everyone with a login can use it, so an admin pays for what all of them read.
- Behind Nginx, allow long answers with `proxy_read_timeout 300s;`.
- **Turn off** deletes the key.
