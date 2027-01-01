---
title: 'Your broker'
description: 'Read your shares from Zerodha, Upstox, Groww or INDmoney, without a file.'
---

RicheButler can ask your broker what you hold and what you paid on average. It only reads, and never trades.

:::note
This was built from the brokers' documentation and tested with made-up answers. Compare the first update with your broker's app.
:::

## What each one needs

| Broker   | Cost                      | For each update                      |
| -------- | ------------------------- | ------------------------------------ |
| Zerodha  | Free, with a Personal app | Log in at Zerodha                    |
| Upstox   | Free                      | Log in at Upstox                     |
| Groww    | ₹499 a month plus tax     | Approve the key at Groww, once a day |
| INDmoney | Free                      | Copy a token from INDstocks          |

Prices are from December 2026. Brokers end every access at night, so updates cannot run by themselves.

## Connect it

1. Open **Investments**, choose **Add investment**, then **From your broker**.
2. Choose **Connect a broker**, and follow the link to make a key:
   - **Zerodha:** at [developers.kite.trade](https://developers.kite.trade), create an app of the type **Personal**. Enter the redirect URL that RicheButler shows.
   - **Upstox:** at [account.upstox.com](https://account.upstox.com/developer/apps), create an app with the same redirect URL.
   - **Groww:** at [groww.in](https://groww.in/trade-api/api-keys), subscribe to the API, then create an **API key** with a secret.
   - **INDmoney:** nothing to do yet.
3. Enter the key and secret. Shares you already have from that broker can stay where they are: choose their account.

The redirect URL has to be the address where you open RicheButler. If you change that address later, change it at the broker too.

## Update

Choose **Update** and allow it at your broker. You see each share and what would change. Nothing is saved until you choose **Save**, and the newest update can be undone.

- You see what you held at the end of the day before. Today's purchases follow tomorrow.
- Where your [imported trades](../../wealth/stocks/) say something else, nothing is changed, and you see the difference.
- Shares bought with borrowed money (MTF) at Zerodha are left out.
- Your broker does not say when you bought, so there is no yearly return and no tax. Import your trades for those.

## Mutual funds and KFintech

KFintech keeps the records of many funds, but offers no access for apps like this one. Use [your CAS](../../wealth/mutual-funds/), which has every fund, also those bought through a broker's app.

## Is it safe?

The key and secret are encrypted on your own server, and no one else can see or use them there, also not in a family space. The access for the day is not saved. A broker's key could also place orders if someone stole it, so [protect your server](../../server/security/). Delete the key at your broker if you stop using it.
