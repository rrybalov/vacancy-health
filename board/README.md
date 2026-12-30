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

## Where things live

| What | File |
| --- | --- |
| County name, logo and colors, and which data source is used | `src/config.ts` |
| Levels of care, their names, update windows, and the Requires and Takes text | `src/data/levels.ts` |
| Data shapes and the `BoardSource` interface | `src/data/types.ts` |
| Made-up counts | `src/data/sample.ts` |
| Filter and matching rules, page address format | `src/lib/filters.ts` |
| Fresh, aging and unknown rules | `src/lib/status.ts` |
| Fair ordering and the distance limit | `src/lib/search.ts` |
| Address search | `src/lib/address.ts` |
| Who a facility takes, and the admission rules under a program | `src/lib/rules.ts` |
| Browser Back and Forward in the preview copy | `src/lib/framedHistory.ts` |
| Male and female counts, and taking or returning a space when a referral is logged | `src/lib/counts.ts` |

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
