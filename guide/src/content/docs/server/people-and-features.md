---
title: 'People and features'
description: 'Create logins, reset passwords, and turn parts of the app on or off.'
---

Open **Settings** at the bottom of the menu. The menu then changes to all settings. Admins find those of the server at its end. **Back to the app** brings the usual menu back. Nothing here shows anyone's money.

## User management

Nobody can sign up alone.

- **Add someone** creates a login with a first password. Give it to them yourself. They must choose their own when they sign in.
- **Send a link instead** makes an invite link. It works for 7 days.
- **Reset link** helps someone who forgot their password. It works for 2 hours.
- With [email set up](../../server/settings/), **Email an invite** and **Email reset link** send the link for you. It is shown too, in case the email does not arrive.
- **Block** logs someone out and keeps them out. Their data stays.
- **Server role** makes someone an admin. At least one working admin always remains.

Links not used yet are listed, and can be cancelled.

## Features

Turn parts of the app on or off for everyone. Turning one off hides it. Nothing is deleted.

| Feature                   | At first | Good to know                                                           |
| ------------------------- | -------- | ---------------------------------------------------------------------- |
| New family spaces         | On       | Spaces that already exist keep working when it is off                  |
| AI assistants             | On       | Off cuts off all of them                                               |
| Bills and SIPs            | On       | No reminders are sent while it is off                                  |
| Investments               | On       |                                                                        |
| Daily price updates       | On       | Downloads fund prices from amfiindia.com. Check their terms            |
| Splitting                 | On       |                                                                        |
| Budgets                   | On       |                                                                        |
| Goals                     | On       |                                                                        |
| Reports                   | On       |                                                                        |
| Cards and bank details    | On       |                                                                        |
| Bank messages             | On       | Read on your own server                                                |
| Bank mail from Gmail      | On       | Asks Google only for people who [connected it](../../money/bank-mail/) |
| Card rewards              | On       |                                                                        |
| Family handover           | On       | Requests stand still while it is off                                   |
| Broker connections        | On       | Asks a broker only when someone taps **Update**                        |
| Bank check                | On       |                                                                        |
| Access for other programs | On       | Off stops every [API key](../../server/api/)                           |
| Daily exchange rates      | On       | Downloads rates from the European Central Bank                         |
| Update notice             | On       | Asks github.com once a day for newer versions                          |

**Daily price updates**, **Daily exchange rates** and **Update notice** are the only ones that contact an outside service by themselves. They download public lists, and send nothing about you.

A switch that cannot be moved is decided by a line such as `FEATURE_REWARDS=0` in the [settings](../../server/settings/#features) of the server.

## The rest of the server

- **[Backups](../../server/backups/)**
- **Reading files:** [text recognition](../../money/read-scans/) and [AI for reading files](../../money/read-with-ai/)
- **Email and status:** [set up email](../../server/settings/#email), its texts, background work and the version
