# Status

Heirtree, first version. Checked December 31, 2026. Port 5207.

## Acceptance criteria

| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to a printed affidavit without help | Met | `tests/e2e/journey.spec.ts`, laptop and 360 px. No title examiner has tried it yet |
| 2 | The court's shares in every case we could enter | Met, 17 of 17 | `docs/BENCHMARK.md`. 12 of the 17 are independent of how we read the rules |
| 3 | Every version of the law, every choice, shares add up | Met | `tests/unit/choices.test.ts`: first day, ordinary day and last day of all 8 versions |
| 4 | Outside our dates or states: a plain no | Met | `tests/unit/choices.test.ts` |
| 5 | How each share came down, with the law | Met | Shares tab, browser test |
| 6 | Backed, accepted by name, or on the missing list | Met | Browser test and `tests/api/titles.test.ts` |
| 7 | Sample lot: 23 heirs, Marie J. Pell 1/36, two links missing | Met | Browser test |
| 8 | A will stops a share until a named person decides | Met | Browser test |
| 9 | Correct, undo one change at a time, history | Met | API and browser tests |
| 10 | Affidavit says draft and marks missing papers | Met | `tests/unit/print.test.ts` reads the words inside every PDF. No attorney or underwriter has seen it yet |
| 11 | Family page shows no shares, notes or scans, can be switched off | Met | `tests/api/share.test.ts`, browser test |
| 12 | Isolation | Met | `tests/api/isolation.test.ts` calls every route as another office |
| 13 | axe WCAG 2.1 AA, 360 px, keyboard | Met | Browser tests visit every page at both sizes |

## Measured

On December 31, 2026, from a clean copy after `npm ci`:

- 381 unit and API tests pass. 28 browser runs pass (14 journeys, laptop and 360 px phone). Both counts are from January 2, 2027. The court cases gave 17 of 17 again that day.
- The website's two scenes are tested at every slider year and every family a visitor can pick. The three sliders of the home page are also tested together on a grid, not at every combination.
- Lighthouse on a phone profile, on a busy machine: home page performance 99, 94 and 95; Virginia page 98; How it works 98. Accessibility, best practices and search 100 on all.
- Home page: 257 KB in all before pictures, 305 KB with them.
- `docker compose up --build` starts, answers its health check, opens the sample and prints an affidavit.
- `npm audit`: no known problems.

## Fixed on January 2, 2027

We opened the official state pages for each rule ourselves that day (`src/engine/rules.ts`, `since`). Shares, the papers and the law list name them when they were used. Tests: `tests/unit/family-law.test.ts`.

- **Virginia, a child adopted by a stepparent** lost the birth parent's land. For deaths from July 1, 1989 the child keeps it (Va. Code 64.2-102(1)). In South Carolina the child still takes nothing from that parent, and Shares, Proof, the person's panel and the affidavit now say why.
- **Two owners with right of survivorship who divorced:** the one left took all. Now each has a separate share (S.C. Code 27-7-40(a)(vii), divorces from August 17, 2000; Va. Code 20-111, divorces from January 1, 1949). The file asks for the divorce order, because it can say something else.
- **One joint owner deeds the whole share to the other:** the giver got the land back at the other's death. That is fixed, with S.C. Code 27-7-40(a)(v) and (vi) for deeds from August 17, 2000. We found no official page for Virginia, so that step asks for an attorney to confirm it.
- **One joint owner sells to an outsider:** we found no official rule in either state. A later death stops the share and asks for an attorney's answer.
- **A father proved after his death:** the file now names the time limit of each state and asks for the dates (Va. Code 64.2-102(4), S.C. Code 62-2-109(2)).
- **Entries no family has** are questions now: a living person of 115 or more, a birth after the mother's death, a parent under 12, dates in the wrong order, the same child entered twice. A death that has not come yet passes nothing on.
- The list of changes shows clock times in the workspace's zone.

## Fixed on January 1, 2027

Deeds with the same date counted in the order they were typed, without a word about it. Now:

- On one exact day each person receives before giving, but only when nobody who does both held a share before that day. Giving first would then move nothing. If the typed order gives other shares, the file gets a point to check that names both results. We keep no old results, so this point is also the sign for a file that was printed before.
- In every other case, and for deeds with only a year or month, the typed order stays. A point to check says that the order decides the shares, and what "receive first" would give. Typing the deeds in the right order corrects it.
- The point is on Proof and on every paper until a named person marks it as checked. The mark belongs to the deeds, their order and the shares it was set for. When one of them changes, it no longer counts (`tests/unit/engine.test.ts`, "deeds with the same written date", and `tests/unit/print.test.ts`).
- A deed with only a year or month gets a point to check when another deed or a death could fall on the other side of it and change a share. No order changes there. It is on Proof and in the list of missing proofs, like the point for a death known only by its year (`tests/unit/engine.test.ts`, "a deed known only by its year or month").

A mark or a paper went on counting when the facts under it changed. Now:

- Each mark and each link from a paper keeps the facts it was given for: a date, how a birth is entered, the children and marriages of a person. It counts while they are the same. A corrected name changes nothing. No database change was needed (`tests/unit/marks.test.ts` has every kind of mark).
- When they change, the point is open again and says who checked it and when. If a paper stood behind it, someone confirms that the paper shows the new facts. Undo makes the mark count again.
- Files from before the update are tested with one that the older version saved, also from a page that was open during the update (`tests/api/marks.test.ts`).
- The family's page asks again for a fact that was accepted without a paper. It does not ask for a paper the office has.
- A widow of two husbands who both owned land had one dower point. She now has two. The same goes for the 120 hours, a child born after the death, an adoption and half blood: one point for each pair of people.

## Not done, and limits

- **A deed with only a year or month** is placed in the middle of it. The point to check for it goes away only when the full date is added.
- **Marks and papers from before January 1, 2027** held no record of what they were given for. They count for what the file said at the update. A mark on a point that was gone by then counts for nothing if the point comes back.
- **What never opens a mark again:** a name, a place, a note or a scan, and a share that changes somewhere else. Three things rest on nothing that can be entered in another way: "left no will", "nobody has said whether they are alive" and a deed.
- **Where the law was not clear to us, the share stops** and asks for an attorney's answer: a stepparent's adoption in Virginia with a death before July 1, 1989, a divorce between joint owners before the dates above or with a third owner, an annulled marriage between joint owners, and a joint owner's deed to an outsider.
- **The date of an adoption is not asked for.** A file with an adoption by someone else has a point to check the order and its date, except where the date changes nothing.
- **No attorney has checked the rules table.** We read the acts and opinions ourselves. For old versions we often read the law as a court quoted it, because the old codes are not online in full.
- **Two states only.** South Carolina from May 14, 1945 and Virginia from March 29, 1923.
- **Left out of the rules:** stepchildren in South Carolina, land that goes to the state, elective shares, creditors' claims, and Virginia's old rule for land a minor had from a parent. The last one stops the share and asks for an attorney's answer.
- **Tree files.** The import lists each date it could not read, and leaves it empty.
- **Large families.** With 380 people, checking every fact takes 1 to 2 seconds, so above 60 people the shares update a moment after you stop.
- Email, Stripe and the contact address are off until the owner sets them. Without them, mail waits in the outbox and the site offers only the free trial.

## Needed from the owner

See the end of `docs/MARKET.md`. Before launch: a lawyer for `src/app/privacy/page.tsx` and `src/app/terms/page.tsx`, and one title attorney in each state.
