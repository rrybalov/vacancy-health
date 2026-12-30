# NextUp bed board (front end)

The clickable bed board: open beds and intake slots at SUD programs and shelters for Allegheny County. React, TypeScript and Vite. It is separate from the marketing site in the repo root.

**Every count, update time and history entry is made up.** Facilities, addresses, phones and admission rules come from the public provider directory. Don't put this in front of anyone placing real clients until the back end is live.

## Run it

```sh
cd board
npm install
npm run dev        # http://localhost:5173
npm test
npm run build      # outputs to dist/
```

`npm run build:preview` makes a copy in `dist-preview/` that runs from any folder.

`npm run format` tidies the formatting of every file (Prettier). Run it before you commit.

## How the code is organized

Everything is in `src/`. Each screen is built from small React components, one per file. A component's styles sit beside it in a `.css` file with the same name.

| Folder      | What's in it                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `app/`      | The shell around every screen: header, toast, the list of screens and addresses                 |
| `features/` | One folder per part of the product (see the next table)                                         |
| `ui/`       | Small building blocks used in more than one place: pills, switches, dropdowns, the "i" button   |
| `lib/`      | The rules, with no screen code: matching, ordering, freshness, counts, wording                  |
| `data/`     | The directory, levels of care, the made-up counts, and the shapes of the data                   |
| `styles/`   | `tokens.css` has the colors, text sizes and spacing. `base.css` has styles shared by many parts |
| `config.ts` | County name, logo and colors, and which data source is used                                     |

## Where to change things

| To change                                                             | Open                                                                                                                                  |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Colors, white space, text sizes, corner rounding, shadows             | `src/styles/tokens.css`                                                                                                               |
| The header, the county logo, the tabs                                 | `src/app/Header.tsx`                                                                                                                  |
| The "Sample counts, not real" notice                                  | `src/app/SampleNotice.tsx`                                                                                                            |
| The count above the cards, and "Last updated"                         | `src/features/board/ResultsSummary.tsx`                                                                                               |
| Which screens exist and their addresses                               | `src/app/router.tsx`                                                                                                                  |
| The board screen as a whole                                           | `src/features/board/BoardPage.tsx`                                                                                                    |
| The filter box (types, sex, level of care, facilities, More filters)  | `src/features/filters/`, starting at `FilterBar.tsx`                                                                                  |
| Folding the filter box to one row on phones (one switch turns it off) | `FOLD_FILTERS_ON_PHONES` in `src/lib/filters.ts`. The row is in `FilterBar.tsx`, and `BoardPage.tsx` decides when it is folded        |
| Cards staying in place when a count changes, and "Update list"        | `src/features/board/useBoardResults.ts` holds the list, `holdOrder()` in `src/lib/search.ts` is the rule, `OrderChanged.tsx` the line |
| Which filters get a removable tag under the box                       | `outOfSight` in `src/lib/filters.ts`, shown by `src/features/board/FilterChips.tsx`                                                   |
| The options each filter offers, and how matching works                | `src/lib/filters.ts`                                                                                                                  |
| Location: address or ZIP search and the distance limit                | `src/features/location/PlaceSearch.tsx`                                                                                               |
| Sort, and the list or map switch                                      | `src/features/location/SortBar.tsx`                                                                                                   |
| A facility card                                                       | `src/features/facility/FacilityCard.tsx` and the parts it lists                                                                       |
| The totals under a card's address ("10 male beds")                    | `src/features/facility/Total.tsx`, wording in `src/lib/totals.ts`                                                                     |
| The "who they take" box for a whole facility                          | `src/features/facility/WhoTheyTake.tsx`, content in `src/lib/rules.ts`                                                                |
| One program's line: name, freshness, Male and Female counts           | `src/features/programs/`, starting at `ProgramLine.tsx`                                                                               |
| Who one program takes (opens under its name, starts closed)           | `src/features/programs/AdmissionRules.tsx`, content in `src/lib/rules.ts`                                                             |
| The Requires and Takes wording for each level of care                 | `PLACEMENT` in `src/data/levels.ts`                                                                                                   |
| Log referral, Log decline, Report a count                             | `src/features/logging/`, starting at `LogActions.tsx`                                                                                 |
| The reasons offered for a decline                                     | `src/lib/declines.ts`                                                                                                                 |
| The saved message and its Undo                                        | `src/app/Toast.tsx`. What each save says is in `src/features/logging/LogForm.tsx`, and `undoLast()` in the data source takes it back  |
| The Undo that stays on a card after the message has gone              | `lastSave` in `src/app/useBoardData.ts`, shown by `src/features/logging/LogActions.tsx`                                               |
| The "Not confirmed, ask the program" line                             | `NotConfirmed` in `src/ui/Detail.tsx`                                                                                                 |
| The facility page                                                     | `src/features/facility/FacilityPage.tsx` and the parts it lists                                                                       |
| The map, its pins and its colors                                      | `src/features/map/` (`baseMap.ts` is the background, `pins.ts` is the pins)                                                           |
| Referrals (the whole organization's), and marking how one ended       | `src/features/referrals/`, outcome names in `src/lib/referrals.ts`                                                                    |
| Search time: what counts as one search, and the 30 minute break       | `src/lib/searchClock.ts`, kept running by `src/app/useSearchClock.ts`                                                                 |
| The tab title of each screen, and where the keyboard lands            | `src/app/usePageTitle.ts`, `src/app/useRouteFocus.ts`                                                                                 |
| The activity log and its filters                                      | `src/features/activity/`                                                                                                              |
| The Help text                                                         | `src/features/help/topics.ts`                                                                                                         |
| Levels of care, their names and update windows                        | `src/data/levels.ts`                                                                                                                  |
| Fresh, aging and unknown rules                                        | `src/lib/status.ts`                                                                                                                   |
| The order of results, and the distance limit                          | `src/lib/search.ts`                                                                                                                   |
| Turning Fair order back on, and the order the board starts in         | `FAIR_ORDER` and `DEFAULT_SORT` in `src/lib/filters.ts`                                                                               |
| Male and female counts, and what a logged referral does to them       | `src/lib/counts.ts`                                                                                                                   |
| Address matching                                                      | `src/lib/address.ts`                                                                                                                  |
| Browser Back and Forward in the preview copy                          | `src/lib/framedHistory.ts`                                                                                                            |
| Made-up counts                                                        | `src/data/sample.ts`                                                                                                                  |
| Data shapes and the `BoardSource` interface                           | `src/data/types.ts`                                                                                                                   |

## House rules

- One component per file, named for what it shows. When a component grows a second job, give that job its own file.
- A component imports its own `.css` file last, after the components it uses, so its styles win over theirs.
- Styles used by one component go in that component's `.css`. Styles shared by several go in `src/styles/base.css`.
- Colors come from the tokens in `src/styles/tokens.css`. Add a token there instead of typing a color into a component. The map is the one exception: its pin and road colors are in `src/features/map/`.
- Screens get the board's data with `useBoard()` and save changes with its `act()`.
- Rules and wording go in `lib/` or `data/`, not inside a component, so they can be tested and changed without touching the screens.
- Nothing a person types is kept about a client. Outcomes and decline reasons are fixed choices.

## Design principles

Ten principles guide every screen. Each has a test, so a new screen can be checked against it.

| Principle                                                    | Test                                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 1. The answer comes first: what's open, for whom, how recent | After a common search on a phone, the first open count shows without scrolling                                   |
| 2. Three levels of text                                      | A card uses three text sizes, plus small print for update times. Blur it, and the name and count still stand out |
| 3. Honest about what we know                                 | Every count has a time beside it, and every gap says to ask                                                      |
| 4. One main action: calling                                  | One button on each card is visibly stronger than the rest                                                        |
| 5. Show what differs                                         | No sentence repeats from card to card in the default view                                                        |
| 6. Color means status                                        | Green is open, pale red is Full, amber is aging, gray is unknown, and none of them is used for anything else     |
| 7. Mistakes are cheap                                        | Every save offers Undo                                                                                           |
| 8. Never lose their place                                    | Open a facility, go back, and nothing has moved                                                                  |
| 9. Works for everyone                                        | The scan and the keyboard run below both pass (WCAG 2.2 AA)                                                      |
| 10. Compact, not bare                                        | A new screen reuses existing parts and adds no new styles                                                        |

What follows from them in the code:

- On a phone the facility's total sits right under its name, the filter box is three short rows, and More filters starts closed. A filter that is on but out of sight gets a removable tag; one that shows as a filled-in button doesn't.
- On a phone the filter box folds to one row once a search is set: "Filters: Detox, Female. Change". It starts open when nothing is set, folds on "Show facilities", and arrives folded when the page opens with a search. With a phone browser's bars showing, that is what puts the first count on the first screen. `FOLD_FILTERS_ON_PHONES = false` turns it off.
- The list is taken when the search changes (a filter, the sort, the location, the distance, or a fresh page load) and held until it changes again. A save, an Undo, a new count or the clock updates a card where it stands, even when it no longer fits the search. A line under Sort then says "The board has changed since this search" and offers "Update list". Nothing moves unless the person asks.
- Call is the only solid button on a card. The log buttons are outlined and quieter.
- The saved message goes away by itself, so nothing can only be done from it. The card keeps an Undo for the last referral, decline or count until the next save, and "Clear all, new client" can be put back from its message.
- A fact nobody has confirmed is never left blank and never repeated: the known facts are listed, then one "Not confirmed, ask the program" line names the rest.
- Every card is laid out in full, and what someone opened (More filters) is kept for the visit, so Back from a facility page lands on the same card.
- Text you can click is underlined. A filled blue pill is something picked or the main action (`--action` in `tokens.css`). Green on the board only means open, and every opening uses the same one (`--open` and `--open-bg`): totals, counts, Open pills and map pins. The marketing site keeps green buttons.
- On a card, the phone number is at the top right with the log buttons under it. The address comes first under the name, then the provider that runs the place, labeled. The website is an icon beside the name.
- Location has its own place on the results row, apart from the filter box.
- White space comes from the `--space-` tokens in `tokens.css`, so one change opens up or tightens every screen.

## Text sizes

There are five text sizes and three weights, all in `src/styles/tokens.css`. Don't type a `font-size` or a number for `font-weight` into a component.

| Token          | Used for                                                | Computer | Phone |
| -------------- | ------------------------------------------------------- | -------- | ----- |
| `--type-page`  | A page's title                                          | 24px     | 26px  |
| `--type-lead`  | The answer: a facility's name and its open counts       | 20px     | 24px  |
| `--type-sub`   | A program's name, a section title                       | 15px     | 18px  |
| `--type-text`  | Everything else                                         | 13px     | 16px  |
| `--type-small` | When a count was last updated, under the program's name | 12px     | 14px  |

Inside `--type-text`, importance comes from weight and color: `--strong` for a label or a button, the `--moss` color for facts that can wait, plain for the rest. `--heavy` is only for the page title, the facility name, the counts and Full. On a phone only `--type-small` is under 16px.

## Accessibility (WCAG 2.2 AA)

Every screen is checked against WCAG 2.2 level AA. Two scripts in `scripts/a11y/` do the checking against a built copy (`npm run build`, then serve `dist/` on a port):

```sh
npm install --no-save axe-core playwright
node scripts/a11y/scan.cjs http://localhost:4181   # axe on every screen state at four widths, plus reflow, text spacing, tap size, field outlines
node scripts/a11y/keys.cjs http://localhost:4181   # every flow with the keyboard only: where focus goes, and that it shows
```

Rules that keep it passing:

- Anything you can click is at least 24px tall and wide, or has that much room around it. A plain text link gets there with padding (`a:not([class])` in `base.css`).
- The outline of a box you type in uses `--edge`, not `--line`. `--line` is too faint to be the only thing marking a control.
- A state is never shown by a pale color alone. Pressed pills and the current tab are filled, and statuses have a word.
- Something that isn't a status never uses a status color. An open log button and a plain tag such as "Out of county" use the neutral `--stone`.
- While the saved message is up, `Toast.tsx` sets `scroll-padding-bottom` on the page, so the keyboard never lands on something hidden under it.
- An icon is drawn (an `svg`), not a letter with its own text size.
- When a control disappears after it is used (a form closes, a chip is removed, a row changes), put the keyboard somewhere sensible. See `LogActions.tsx`, `FilterChips.tsx` and `ReferralRow.tsx`.
- When a narrow screen needs a different order, change the order in the component with `useMediaQuery`, not with CSS `order`, so the keyboard follows what is seen.
- Each screen calls `usePageTitle()` and has one `<h1>` (use `<PageTitle>`). An "i" button sits beside a heading, not inside it.
- Links that repeat on every card say which facility they are for in their `aria-label`, starting with the words on screen.

**Fair order is switched off.** The board starts with open first, then the most recently updated. Places that confirmed they fit always come before possible matches. The shuffle is still in `src/lib/search.ts` and its tests still run, so `FAIR_ORDER = true` brings the Sort option and its Help text back.

**Requires and Takes are the standard ASAM placement guidance for each level, not a program's own rules.** Someone clinical should review the wording in `PLACEMENT` before real use.

To connect the back end, write a new `BoardSource` and set it in `src/config.ts`. The screens don't change.

## Data files

`src/data/directory.json` is generated from the shared provider directory:

```sh
node scripts/build-directory.mjs <path to allegheny_bh_providers.json>
```

- Two sites the state register lists as closed are left out.
- Shelters are in `scripts/inputs/shelters.json`, from the county's Continuum of Care list (March 26, 2026). Domestic violence shelters have no address on purpose.
- Coordinates the directory lacks are in `scripts/inputs/geocodes.json`, matched from Overture Maps places. `zip` precision means the pin is only the middle of the ZIP code.
- `public/map/streets.json` is the address search list, built by `scripts/build-addresses.py`. It covers Allegheny County and nearby towns. House numbers come from Overture Maps places and addresses, so a spot is usually right to within a few blocks, and a street with no known numbers uses its middle. Typed addresses never leave the browser.
- The base map in `public/map/` is built from Overture Maps and OpenStreetMap data and served by us, so no map company sees what people look up. Keep the attribution on the map. `scripts/overture-download.py`, `geocode.py` and `build-basemap.py` rebuild it.

## Deploy

`wrangler.jsonc` describes a second Cloudflare Worker, `nextup-board`, meant for app.vacancyhealth.com. It isn't created yet. Put Cloudflare Access in front of it before the first deploy.
