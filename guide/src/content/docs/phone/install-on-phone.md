---
title: 'On your phone'
description: 'Add RicheButler to your home screen, get notifications, and write down expenses without a connection.'
---

There is nothing to download from a store. Open your server's address in the phone's browser, sign in, and add it to the home screen:

- **iPhone:** in Safari, open the share menu and choose **Add to Home Screen**.
- **Android:** in Chrome, open **Settings** in RicheButler, then **Device and data**, and choose **Install**. If the button is not there, open Chrome's menu and choose **Install app**.

It then opens like an app, with the butler as its icon.

Your phone has to reach your server. At home that can be its address on your network. Away from home, see [HTTPS and a domain](../../server/https/).

## Notifications

The bell at the top opens the newest ones. Choose the envelope to mark one as read or unread, or **See all** for the whole list.

Open **Settings**, **Device and data**, and turn on **Notifications on this device**. Your phone then shows payment reminders, security messages and requests from AI assistants while the app is closed.

- It needs an address that starts with `https`.
- On an iPhone, add the app to your home screen first and open it from there. Safari itself cannot show them.
- They never contain amounts. Google, Apple, Mozilla or Microsoft deliver them, depending on your browser, but cannot read them.
- Your server needs to reach the internet to send them. They can take a minute.
- Messages about people, backups and new versions wait until the morning. Turn off whole kinds under **Notifications**.
- Logging out ends them on that phone.

Nothing arrives? Check that your phone allows notifications for RicheButler or your browser. An admin sees under **Settings**, **Email and status** whether sending works.

## Without a connection

Open **Settings**, **Device and data**, and turn on **Add money without a connection**. New entries wait on the phone and are sent when the server can be reached again. A bar at the top says what still waits.

- It needs an address that starts with `https`.
- It keeps your account names, balances and categories on that phone. They are not encrypted by the app, so turn it on only on your own phone, with a screen lock.
- Logging out deletes them.

## Payments by themselves

Your phone can also pass on your bank's text messages. See [Bank messages](../../money/bank-messages/).
