# NextUp by Vacancy Health marketing site

Single-page marketing site for [vacancyhealth.com](https://vacancyhealth.com), built with [Astro](https://astro.build). Static output, no server needed.

## Run it

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs to dist/
npm run preview   # serve the built site
```

Requires Node 22.12 or newer.

## Where things live

| What | File |
| --- | --- |
| Name, tagline, contact email, region | `src/config.ts` |
| Colors, fonts, spacing (design tokens) | `src/styles/global.css` (`:root`) |
| Page sections, in order | `src/pages/index.astro` |
| Each section | `src/components/*.astro` |
| Logo and mark (NextUp brand v3) | `src/components/Logo.astro`, `src/components/Mark.astro`, `public/favicon.svg` |

## Demo request form

Set `PUBLIC_FORM_ENDPOINT` (see `.env.example`) to any form backend that accepts a normal HTML POST, such as Formspree or Basin, and submissions arrive by email. Without it, the form falls back to opening the visitor's mail app.

## Deploy

Hosted on Cloudflare Workers (static assets, free plan). `wrangler.jsonc` points Cloudflare at `dist/`.
In Cloudflare: Workers & Pages > Create > Import a repository, build command `npm run build`, deploy command `npx wrangler deploy`.
Add `PUBLIC_FORM_ENDPOINT` as a build variable there.

## Before launch

- [x] Swap in the real logo and brand colors (NextUp brand extension v3)
- [ ] Verify the figures in `src/components/Problem.astro` and link sources
- [ ] Confirm the contact email in `src/config.ts`
- [ ] Connect the form backend
- [ ] Add an Open Graph image (`public/og.png`)
