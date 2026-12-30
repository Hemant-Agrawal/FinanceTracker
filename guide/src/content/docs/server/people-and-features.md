---
title: 'People and features'
description: 'Create logins, reset passwords, and turn parts of the app on or off.'
---

Admins have a **Server admin** page with three tabs. It never shows anyone's money.

## People

Nobody can sign up alone.

- **Add someone** creates a login with a first password. Give it to them yourself. They must choose their own when they sign in.
- **Send a link instead** makes an invite link. It works for 7 days.
- **Create password reset link** helps someone who forgot theirs. It works for 2 hours.
- **Block** logs someone out and keeps them out. Their data stays.
- **Server role** makes someone an admin. At least one working admin always remains.

Links not used yet are listed, and can be cancelled.

## Features

Turn parts of the app on or off for everyone. Turning one off hides it. Nothing is deleted.

| Feature                   | At first | Good to know                                                |
| ------------------------- | -------- | ----------------------------------------------------------- |
| New family spaces         | On       | Spaces that already exist keep working when it is off       |
| AI assistants             | On       | Off cuts off all of them                                    |
| Bills and SIPs            | On       | No reminders are sent while it is off                       |
| Investments               | On       |                                                             |
| Daily price updates       | On       | Downloads fund prices from amfiindia.com. Check their terms |
| Splitting                 | On       |                                                             |
| Budgets                   | On       |                                                             |
| Goals                     | On       |                                                             |
| Reports                   | On       |                                                             |
| Cards and bank details    | On       |                                                             |
| Bank messages             | On       | Read on your own server                                     |
| Card rewards              | On       |                                                             |
| Family handover           | On       | Requests stand still while it is off                        |
| Bank check                | On       |                                                             |
| Access for other programs | On       | Off stops every [API key](../../server/api/)                |
| Daily exchange rates      | On       | Downloads rates from the European Central Bank              |

**Daily price updates** and **Daily exchange rates** are the only ones that contact an outside service by themselves. They download public lists, and send nothing about you.

A switch that cannot be moved is decided by a line such as `FEATURE_REWARDS=0` in the [settings](../../server/settings/#features) of the server.

## Server

Shows [backups](../../server/backups/), [AI for reading files](../../money/read-with-ai/), a test email, background work and the version.
