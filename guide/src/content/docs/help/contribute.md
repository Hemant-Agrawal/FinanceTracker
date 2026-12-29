---
title: 'Contribute'
description: 'Report a problem, improve these pages, or work on the code.'
---

Reports, ideas, better wording and code are all welcome.

:::danger[Everything here is public]
Never post real names, account or card numbers, amounts, PANs, passwords, `.env` files, backups or statements. Replace them with made-up ones first.
:::

## Report something

- **A bug or an idea:** [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues/new/choose).
- **A statement or message that is not read right:** use the form for it. This helps most right now.
- **A security problem:** follow the [security policy](https://github.com/Hemant-Agrawal/RicheButler/blob/master/SECURITY.md), not a normal issue.

## Improve these pages

Choose **Edit page** at the bottom of any page. The pages are Markdown files in the folder `guide`. To see your change:

```bash
cd guide && npm install && npm run dev
```

## Work on the code

You need Node.js 24. A local Postgres is included.

```bash
npm install
```

```bash
npm run dev
```

The app opens at `http://localhost:5180`. To fill it with made-up people and money, run this in a second terminal:

```bash
npm run dev:seed
```

| Folder              | What is in it                                       |
| ------------------- | --------------------------------------------------- |
| `apps/web`          | The React app                                       |
| `apps/server`       | The NestJS server. Business rules are in `src/core` |
| `packages/contract` | Types shared by both                                |
| `machine-learning`  | Optional text recognition, in Python                |
| `site`              | The landing page                                    |
| `guide`             | These pages                                         |

Changes go to the branch `develop`. Read [CONTRIBUTING.md](https://github.com/Hemant-Agrawal/RicheButler/blob/develop/CONTRIBUTING.md) first, then [the plan](https://github.com/Hemant-Agrawal/RicheButler/blob/develop/docs/PLAN.md) and [the design](https://github.com/Hemant-Agrawal/RicheButler/blob/develop/docs/DESIGN.md).
