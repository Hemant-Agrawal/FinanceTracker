---
title: 'Bank messages'
description: 'Let your phone pass on the text messages of your bank, so payments are written down by themselves.'
---

Your bank sends a text message for each payment. Your phone can pass it on to your server, and the payment is written down.

## Before you start

- Your phone must reach your server, also away from home. That usually means [HTTPS and a domain](../../server/https/), or a VPN.
- It takes about five minutes for each phone.

## Set up a phone

1. In the app, open **Settings**, then **Bank messages**, and choose **Add phone**.
2. Give it a name. You get an **address** and a **key**. The key is shown only once.
3. Follow the steps for your phone:

### iPhone

1. Open **Shortcuts**, then **Automation**, and add a new one for **Message**.
2. Choose **Message contains** and type `Rs`. Add a second one for `INR` later. Choose **Run immediately**.
3. Add the action **Get contents of URL** and paste the address.
4. Open its details: method **POST**, a header named `Authorization` with the key, and as request body a JSON field named `text` with the **Message** of the automation.

### Android

1. Install an automation app that can react to text messages and send web requests, such as MacroDroid.
2. As trigger, choose a received message that contains `Rs` or `INR`.
3. As action, choose an HTTP request: method **POST** to the address, content type `text/plain`, and the message text as body.
4. Add a header named `Authorization` with the key.

## The first message

The app does not know yet which account "A/c XX1234" is. It asks once under **To check**. You can also enter the last digits yourself, on the page of the account. Separate several with commas, for example for its debit card.

## The balance in a message

Many banks add what is left in the account, such as "Avl Bal Rs 12,345.67". The app compares the newest one with its own balance:

- **They agree:** the page of the account says so, under **Check against your bank**.
- **They differ:** a sign stands next to the account under **Accounts**, and its page names both amounts. A payment may be missing, or there twice. The sign goes once both agree.

Some differences are no mistake, such as money that is on hold. The app changes nothing by itself. This works for bank accounts in rupees, not for cards, because their messages name the limit that is left.

## Good to know

- **Private:** your own server reads the amount, shop, date and last digits. It asks no outside service and does not keep the message.
- **The key can only add payments.** It cannot see anything. Remove the phone to make its key useless.
- **Codes and offers are ignored.** So are messages it does not understand, so compare with your bank now and then.
- **Statement later?** Import it as usual. Payments that already came in as messages are offered as the same ones.

:::caution
This was tested with made-up messages only, also the balances. If a real one is not recognised, [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues) with everything personal replaced.
:::
