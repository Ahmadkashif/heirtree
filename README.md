# Heirtree

For title companies and closing attorneys. When land passes down without a will, dozens of cousins can own it. Heirtree works out who holds how much, and which proofs are missing.

![The sample lot: 23 heirs, and two links with no paper](docs/screenshots/main.png)

The law that divides a person's land is the law on the day they died. In South Carolina a widow with two children took a third until June 30, 1987, and a half after that. Draw the family once, and Heirtree applies the right version to each death, shows how every share came down, and prints a draft affidavit for an attorney to review.

**Covers** land in South Carolina, for deaths from May 14, 1945, and in Virginia, for deaths from March 29, 1923. For other states and earlier deaths it says so and does not guess.

## Run it

```sh
npm ci
npm run dev          # http://127.0.0.1:5207
```

or `docker compose up --build`. The home page has a sample file that needs no account. `npm run seed` makes a sample workspace you can sign in to and prints its sign-in. Nothing in `.env.example` is needed on your own computer.

| Command | Does |
|---|---|
| `npm test` | Unit and API tests |
| `npm run test:e2e` | Whole journeys in a browser, at 1280 and 360 px, with axe on every page. First time: `npx playwright install chromium`, or set `PW_CHANNEL=chrome` to use your own Chrome |
| `npm run bench` | Measures the engine and writes `docs/BENCHMARK.md` |
| `npm run outbox` | Shows emails that were kept because no email account is set |
| `npm run backup` | Copies the database and files safely while running |
| `node tests/shots.mjs` | Takes the website's pictures of the product again, with the server running |

## How well it works

We entered 17 families whose shares a South Carolina or Virginia court worked out. Heirtree gives the court's shares in **17 of 17**. Using today's law for every death gives them in **10**, and an equal split in **8**. We read part of the rules from 5 of those opinions, so the independent score is **12 of 12**. It is a small test. Every case, and what it doesn't show: [docs/BENCHMARK.md](docs/BENCHMARK.md).

## How it is built

- `src/engine` is the rules and the fractions: plain TypeScript, exact fractions, no framework. `rules.ts` holds each version of the law with its dates and links. `settle.ts` walks the deaths in order, `descend.ts` divides one, and `gaps.ts` finds what each fact is worth.
- `src/product` is what a file holds, GEDCOM and typed lists, and the printed papers.
- `src/site/courts.ts` is the 17 court cases. The website and the benchmark both count from it.
- `src/server` is shared account, workspace and file code. `src/app` and `src/client` are the pages.
- Data is one SQLite file and a folder, both in `DATA_DIR`.

When the rules can't finish, that share stops and says what is needed. It never fills a gap with a guess.

## Keeping it right

Read each state's law again every quarter. When it changes, end the old version in `rules.ts`, add the new one with its first day, and add its case to `descend.ts`. Old deaths keep the old rule. Then run `npm test` and `npm run bench`.

To restore a backup, stop the app, put the backup's files into `DATA_DIR`, and start it.

## What it does not do

It does not find living people, read scans, decide what a will means, or give legal advice. It leaves out creditors' claims and elective shares. See [docs/PRODUCT.md](docs/PRODUCT.md). `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and **need a lawyer's review before launch**.

Data and font licenses: [DATA_LICENSES.md](DATA_LICENSES.md).

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
