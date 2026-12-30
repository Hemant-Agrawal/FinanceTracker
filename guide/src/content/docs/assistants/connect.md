---
title: 'Connect an AI assistant'
description: 'Let Claude answer questions about your money, or write down what you spent.'
---

You can connect an assistant such as Claude through MCP, an open standard for this. Then you can ask "How much did we spend on eating out this year?", or say "I paid 450 for lunch from HDFC".

:::caution
What the assistant reads is sent to the company that runs it, such as Anthropic for Claude. This app cannot control what happens to it there.
:::

## 1. Create a connection

Open **Settings**, then **AI assistants (MCP)**, and choose **Connect**. Give it a name, and choose:

- **What it may do.** Start with **Only look**. See [what each level means](../../assistants/what-they-can-do/).
- **What it may see.** Only the spaces you tick.

You get an address and an access key. The key is shown only once.

## 2. Add it to your assistant

### Claude Code

Copy the command that the app shows, and run it in a terminal. It looks like this:

```bash
claude mcp add --transport http richebutler https://money.example.com/mcp --header "Authorization: Bearer YOUR_KEY"
```

This works with any address your computer can reach, also `http://localhost:7227`.

### The Claude app and claude.ai

1. Open **Settings**, then **Connectors**, and add a custom connector.
2. Paste the address. If asked how to sign in, choose no sign-in.
3. Under request headers, choose `authorization` and paste the access key, including the word `Bearer`.

These connect over the internet, so your server needs a public `https://` address on port 443. See [HTTPS and a domain](../../server/https/).

## 3. Try it

Ask: "What are my accounts, and what is in them?"

## Stop it

Open **Settings**, then **AI assistants (MCP)**, and choose **Disconnect**. It loses access at once. An admin can turn off assistants for everyone under **Features**.
