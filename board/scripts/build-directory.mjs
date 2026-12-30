// Turns the shared provider directory into the compact file the board loads.
// Usage: node scripts/build-directory.mjs <path to allegheny_bh_providers.json>
import { readFileSync, writeFileSync } from 'node:fs';

const here = (p) => new URL(p, import.meta.url);
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const dir = json(process.argv[2]);
const geo = json(here('./inputs/geocodes.json'));
const shelters = json(here('./inputs/shelters.json'));
const LINK_PHONE = '866-730-2368';

const POPS = [
  ['pregnant', /pregnan|postpartum/i],
  ['parenting', /with children|with their children/i],
  ['veterans', /veteran|military/i],
  ['lgbtq', /lgbtq/i],
  ['cooccurring', /co-occurring mental|SMI|psychosis/i],
  ['justice', /criminal justice/i],
];
const PAYERS = [
  ['medicaid', /^Medicaid/],
  ['medicare', /^Medicare/],
  ['private', /^Private/],
  ['county', /County funds|block grant|Other State funds/],
  ['selfpay', /Self-pay/],
  ['va', /^VA$|TRICARE/],
];
const MOUD = [
  ['methadone', /methadone/i],
  ['buprenorphine', /buprenorphine/i],
  ['naltrexone', /naltrexone/i],
];
const pick = (table, list) =>
  table.filter(([, re]) => (list ?? []).some((x) => re.test(x))).map(([k]) => k);

const nameOf = (f) => {
  const site = f.site_name;
  if (site && /LLC|\bInc\b/.test(f.name) && site.length > 20 && !/LLC/.test(site)) return site;
  const name = f.name.replace(/,? (LLC|Inc\.?)$/i, '');
  return site && !/LLC/.test(site) ? `${name} - ${site}` : name;
};
const phoneOf = (s) => (s ?? '').trim() || null;

const facilities = [];
for (const f of dir.facilities) {
  // Sites that look closed in the state register stay hidden until an Admin confirms them.
  if (f.status !== 'active') continue;
  const programs = f.programs
    .filter((p) => p.domain === 'SUD' && p.status === 'active')
    .map((p) => {
      const groups = p.ages.groups ?? [];
      return {
        id: p.program_id,
        level: p.level_of_care_code.replace('SUD-', ''),
        ages: [
          groups.some((g) => g !== 'children_adolescents') && 'adults',
          groups.includes('children_adolescents') && 'adolescents',
        ].filter(Boolean),
        sex: p.genders_served.length ? p.genders_served.map((g) => g[0]).sort() : null,
        pops: pick(POPS, p.populations_served),
        payers: pick(PAYERS, p.payment_accepted),
        // Only the federal locator lists every payer, so "not listed" means "no" only there.
        payersComplete: p.sources.includes('samhsa') && p.payment_accepted.length > 0,
        moud: pick(MOUD, p.medications),
        capacity: p.capacity_unit === 'beds' ? p.licensed_capacity : null,
        loca: p.referral.requires_loca,
        phone: phoneOf(p.referral.phone),
        how: p.referral.how[0] ?? null,
      };
    });
  if (!programs.length) continue;
  const g = f.geo?.lat
    ? { lat: f.geo.lat, lng: f.geo.lng, precision: 'address' }
    : geo[f.facility_id];
  const services = f.facility_services ?? {};
  facilities.push({
    id: f.facility_id,
    kind: 'treatment',
    name: nameOf(f),
    org: f.organization.name,
    street: f.address.street,
    city: f.address.city === 'Aliquip' ? 'Aliquippa' : f.address.city,
    zip: f.address.zip, // The directory cuts this name short.
    outOfCounty: !f.in_allegheny_county,
    lat: g?.lat ?? null,
    lng: g?.lng ?? null,
    approx: g ? g.precision === 'zip' : false,
    phone: phoneOf(f.phones.intake) ?? phoneOf(f.phones.main),
    website: f.website ?? null,
    email: null,
    hours: f.hours ?? null,
    languages: services.languages ?? [],
    transport: (services.ancillary ?? []).includes('Transportation assistance'),
    courtOrdered: (services.ancillary ?? []).includes('Court-ordered outpatient treatment'),
    access: null,
    note: null,
    programs,
  });
}
const treatment = facilities.length;
for (const s of shelters) {
  const g = geo[s.geo];
  facilities.push({
    id: s.id,
    kind: 'shelter',
    name: s.name,
    org: s.org,
    street: s.street ?? null,
    city: s.city ?? null,
    zip: s.zip ?? null,
    outOfCounty: false,
    lat: g?.lat ?? null,
    lng: g?.lng ?? null,
    approx: g ? g.precision === 'zip' : false,
    phone: s.phone ?? LINK_PHONE,
    phoneLabel: s.phone ? undefined : 'Allegheny Link',
    website: null,
    email: null,
    hours: null,
    languages: [],
    transport: false,
    courtOrdered: false,
    access: s.access,
    note: s.note ?? null,
    programs: [
      {
        id: `${s.id}:SHELTER`,
        level: 'SHELTER',
        ages: ['adults'],
        sex: s.sex ?? null,
        pops: s.pops ?? [],
        payers: [],
        payersComplete: false,
        moud: [],
        capacity: null,
        loca: false,
        phone: null,
        how: null,
      },
    ],
  });
}
writeFileSync(
  here('../src/data/directory.json'),
  '[\n' + facilities.map((f) => JSON.stringify(f)).join(',\n') + '\n]\n',
);
console.log(
  `${facilities.length} facilities (${treatment} treatment, ${shelters.length} shelters), ${facilities.reduce((n, f) => n + f.programs.length, 0)} programs; no location: ${facilities
    .filter((f) => f.lat == null)
    .map((f) => f.name)
    .join(', ')}`,
);
