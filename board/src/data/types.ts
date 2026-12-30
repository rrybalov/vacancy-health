import type { LevelCode } from './levels';

export type Sex = 'm' | 'f';
export type AgeGroup = 'adults' | 'adolescents';
export type Payer = 'medicaid' | 'medicare' | 'private' | 'county' | 'selfpay' | 'va';
export type Population = 'pregnant' | 'parenting' | 'veterans' | 'lgbtq' | 'cooccurring' | 'justice';
export type Moud = 'methadone' | 'buprenorphine' | 'naltrexone';
export type Source = 'email' | 'ehr' | 'portal' | 'caseworker';

export interface Program {
  id: string;
  level: LevelCode;
  ages: AgeGroup[];
  /** null means nobody has confirmed it. */
  sex: Sex[] | null;
  pops: Population[];
  payers: Payer[];
  /** true when the source lists every payer, so a missing one really means "no". */
  payersComplete: boolean;
  moud: Moud[];
  capacity: number | null;
  loca: boolean;
}

export interface Facility {
  id: string;
  kind: 'treatment' | 'shelter';
  name: string;
  org: string;
  street: string | null;
  city: string | null;
  zip: string | null;
  outOfCounty: boolean;
  lat: number | null;
  lng: number | null;
  /** true when the pin sits at the middle of the ZIP code, not the street address. */
  approx: boolean;
  phone: string | null;
  phoneLabel?: string;
  website: string | null;
  hours: string | null;
  languages: string[];
  transport: boolean;
  courtOrdered: boolean;
  access: string | null;
  note: string | null;
  programs: Program[];
}

export interface SpaceGroup {
  label: string;
  /** null means open to anyone the program takes. */
  sex: Sex | null;
  open: number;
}

/** What a provider last told us about one program. */
export interface Availability {
  status: 'open' | 'full';
  /** null when the provider only said "we have openings". */
  open: number | null;
  breakdown: SpaceGroup[];
  waitlist: number | null;
  /** Next intake date, ISO. */
  nextIntake: string | null;
  /** Spaces expected to open, ISO date and count. */
  expected: { count: number; on: string } | null;
  updatedAt: number;
  source: Source;
  by: string;
}

export interface Change {
  id: string;
  programId: string;
  at: number;
  source: Source;
  by: string;
  from: string;
  to: string;
}

export interface Board {
  facilities: Facility[];
  availability: Record<string, Availability | undefined>;
  /** true while the counts are made up. */
  sample: boolean;
}

/** The one place the screens get data from. The back end replaces this, not the screens. */
export interface BoardSource {
  getBoard(): Promise<Board>;
  getHistory(facilityId: string): Promise<Change[]>;
}
