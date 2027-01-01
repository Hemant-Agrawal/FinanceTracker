# Contributing

Thank you for helping. Reports, ideas, better wording and code are all welcome.

**This project is about money, and everything here is public.** Never put real names, account or card numbers, amounts, PANs, passwords, `.env` files, backups or statements into an issue, a pull request or a test. Replace them with made-up ones first. To show the layout of a statement or bank message, keep its shape and change every letter and number that says something about a person.

## Reporting something

- **A bug or an idea:** open an [issue](https://github.com/Hemant-Agrawal/RicheButler/issues/new/choose).
- **A statement or bank message that is not read right:** use the form for it. This helps most right now, because the readers were only tested with made-up files.
- **A security problem:** do not open a normal issue. See [SECURITY.md](SECURITY.md).

## Before you write code

- For anything larger than a small fix, open an issue first. It would be a pity if your work did not fit.
- Read [docs/PLAN.md](docs/PLAN.md) and [docs/DESIGN.md](docs/DESIGN.md). They hold what was decided, and what is not planned.
- If your change alters a decision, change the document in the same pull request.

## Setting up

You need Node.js 24. A local Postgres is included.

```bash
npm install
```

```bash
npm run dev
```

The app opens at http://localhost:5180. To fill it with made-up people and money, run this in a second terminal. Their logins are in `apps/server/dev/settings.ts`.

```bash
npm run dev:seed
```

## Rules for the code

- **Business rules and permission checks** go in `apps/server/src/core`, never in controllers or screens.
- **Every read and change** checks who is asking. Someone outside gets the same answer as for something that does not exist.
- **Amounts** are whole numbers in the smallest unit, such as paise. Never use decimals for money.
- **Secrets, amounts and personal details** never go into logs, errors or notifications.
- **The database:** never edit a migration that was released. Change `apps/server/src/db/schema.ts`, then add one with `npm run db:generate -w @richebutler/server`.
- **Routes for the mobile app** are described in `packages/contract/openapi.json`. Never edit that file. When a test says it is out of date, run `npm run api:spec`, then `apps/mobile/tool/generate-client.sh`.
- **Reading of files:** the mobile app uses the website's code for it. When a test says that `apps/mobile/assets/reader` is out of date, run `npm run reader -w @richebutler/web`.
- **The mobile app** has its own checks and commands, see [apps/mobile](apps/mobile/README.md).
- **Imports** from `src/` use the `@/` alias, such as `@/ui/button`.
- **Libraries:** only add one when it is really needed, and only with a permissive licence such as MIT, Apache-2.0, BSD or ISC. Say in the pull request why it is worth it.
- **Outside services:** the app calls none by itself, except for two public price lists that an admin can turn off. Google is only asked for the mail of people who connected their Gmail. Brokers are asked only when someone taps Update. No tracking of any kind.
- **Words on screen** are short and plain. Say what happened and what to do next.
- **Screens** have to work from 320 pixels wide, with a keyboard, in light and dark.

New rules in `core` need tests, also for people who may not do it. Tests use made-up data only.

## Sending a change

1. Fork the repository, and make a branch from `develop`.
2. Keep one pull request to one topic.
3. Run all of these. The second one rewrites files.

```bash
npm run lint
```

```bash
npm run format
```

```bash
npm run test
```

```bash
npm run build
```

4. Open the pull request against **`develop`**. `master` only gets what is ready for a release.
5. Say what changes for people who use the app, and how you tried it. Add a screenshot with made-up data if it can be seen.

You may use AI tools. You answer for the change all the same: read it, understand it and try it before you send it.

## Licence

The project is under [AGPL-3.0](LICENSE). By sending a change you agree that it is published under the same licence. There is nothing to sign, and your work stays yours.

Please also read the [code of conduct](CODE_OF_CONDUCT.md).
