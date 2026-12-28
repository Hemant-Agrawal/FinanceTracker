# Security

This app holds people's money data, so thank you for looking closely.

## Reporting a problem

**Please do not describe it in a public issue.**

1. Open the [Security tab](https://github.com/Hemant-Agrawal/FinanceTracker/security) and choose **Report a vulnerability**. Only the maintainers can read it.
2. If you do not see that button, open an issue that only says you found a security problem, without any details. You then get a private way to talk.

It helps to know the version, how to repeat it, and what someone could do with it. Use made-up data only.

This is a small project without a security team or rewards. You get an answer as soon as possible, and credit in the release notes if you want it. Please give us time to fix it before you publish.

## Which versions get fixes

Only the newest release. The app does not update itself, so please update at least once a month, after making a backup.

## What to try, and what not

Try it on your own installation, with the made-up data of `npm run dev:seed`. Never on someone else's server, and never with other people's data.

## What is known already

- Whoever runs a server has its `APP_SECRET`, and could decrypt the saved cards and bank details.
- Someone who can read the database directly sees everything that is not encrypted by the app, such as transactions.
- [docs/PRODUCTION-CHECKLIST.md](docs/PRODUCTION-CHECKLIST.md) lists what is protected and what is still open.
