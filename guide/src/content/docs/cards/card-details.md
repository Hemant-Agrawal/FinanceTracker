---
title: 'Cards and bank details'
description: 'Keep card numbers, IFSC codes and account numbers encrypted, and share them safely.'
---

![Saved cards with only their last four digits, and what they give back](../../../assets/cards.webp)

Never search for a card number or IFSC again. Open **Accounts**, then **View all** next to **Cards**, to save a card. Open an account to save its number, IFSC, branch and customer ID.

- Everything is stored encrypted.
- It is shown only after **Show all details**, for 30 seconds, and hides when you leave the page.

:::danger[No CVV, no PIN]
There is no place for them, on purpose. Please do not write them in the note either. With them, one look would be enough to spend your money.
:::

## Share one

1. [Connect](../../together/friends/) with the person first.
2. Open the card and choose to share it.
3. Pick the person, and for how long: a day, a week, or until you stop it.

They see all of it when they tap **Show all details**. OTPs still go to your own phone.

**You are told each time they look**, in the app and by email if the server has email set up. **Who looked** keeps the full record. The other person sees their own looks there. Nobody can delete it.

Stopping does not take back what someone already saw.

## If you change servers

Card details are encrypted with the `APP_SECRET` of your server. Keep a copy of your `.env`, or they cannot be read again. See [Change APP_SECRET](../../server/change-secret/).
