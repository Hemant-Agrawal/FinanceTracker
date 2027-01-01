---
title: 'Get the app'
description: 'Install RicheButler on an Android phone, and what to do on an iPhone.'
---

RicheButler has an app of its own for phones. It has your home page, transactions and accounts, budgets, bills, the calendar and goals, net worth, investments and loans, cards and rewards, splitting, your family space and the family handover. Everything else, such as statements, reports and settings of the server, is in the browser.

It only talks to your own server, which needs version 0.3.9 or newer. Your phone has to reach that server, see [HTTPS and a domain](../../server/https/).

## Android

**[Download the app for Android](https://github.com/Hemant-Agrawal/RicheButler/releases/download/android-latest/richebutler.apk)**

1. Open this page on your phone and tap the link above. The app comes from GitHub, not from the Play Store.
2. Open the file. The first time, your phone asks whether your browser may install apps. Allow it, and go back.
3. Open RicheButler and type the address of your server, the same one as in the browser. Then log in.

Your phone may warn about apps from outside the Play Store. Only go on if you downloaded the file from the link above. You can take the permission away from your browser again afterwards, in the settings of your phone.

:::note
During 2027, Google makes Android ask for more steps before it installs apps whose developer is not registered with Google. If your phone refuses the app, use the [website on your home screen](../../phone/install-on-phone/) and [tell us](https://github.com/Hemant-Agrawal/RicheButler/issues).
:::

### Update it

The app does not look for new versions by itself. Download it again from here and install it over the old one. You stay logged in. [What is in the newest version](https://github.com/Hemant-Agrawal/RicheButler/releases/tag/android-latest)

The app and the server have versions of their own, so they do not have to match. When a server is too old for the app, the app says so.

### Check the file

Next to each version is a file `richebutler.apk.sha256`. The command `sha256sum richebutler.apk` must show the same letters and digits.

## iPhone and iPad

The app is not in the App Store yet, and Apple allows no installing from a website. Until then, [add the website to your home screen](../../phone/install-on-phone/). It can do more than the app, and also shows notifications.
