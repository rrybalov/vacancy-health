import type { LevelCode } from './levels';

export type Sex = 'm' | 'f';
export type AgeGroup = 'adults' | 'adolescents';
export type Payer = 'medicaid' | 'medicare' | 'private' | 'county' | 'selfpay' | 'va';
export type Population =
  'pregnant' | 'parenting' | 'veterans' | 'lgbtq' | 'cooccurring' | 'justice';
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
  phone: string | null;
  /** Referral steps, when the program gives any. */
  how: string | null;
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
  email: string | null;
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
  source: Source | 'referral';
  by: string;
  from: string;
  to: string;
  note?: string;
}

/** A space inside a program, such as "Female". null when the program gives one number or none. */
export type Space = string | null;

export type DeclineReason = 'full' | 'client' | 'insurance' | 'unreachable' | 'other';

/**
 * Where a referral stands. `logged` means no outcome yet.
 * The rest are marked by hand, from a fixed list, by anyone at the organization that logged it.
 */
export type ReferralState = 'logged' | 'admitted' | 'noshow' | 'declined' | 'cancelled';
/** The outcomes that need no reason. A decline also records why (see logDecline). */
export type Outcome = 'admitted' | 'noshow';

/** The person using the board. */
export interface Viewer {
  name: string;
  /** The organization they refer for, such as Pathways. */
  team: string;
}

/** A referral someone made by phone or website. It never holds anything about the client. */
export interface Referral {
  id: string;
  programId: string;
  space: Space;
  at: number;
  /** Who logged it, and the organization they refer for. */
  by: string;
  team: string;
  /** true when the person looking at the board logged it. */
  mine: boolean;
  /**
   * How long the search took, in milliseconds: from the first thing the person did on the board
   * to this referral (see lib/searchClock.ts). null when it wasn't timed.
   */
  searchMs: number | null;
  state: ReferralState;
  /** When the outcome was marked. null while there is none. */
  outcomeAt: number | null;
  /** Why the program said no, when it did. */
  declineReason: DeclineReason | null;
  /** The count this referral took a space from, by its update time. null when there was no known count. */
  tookFrom: number | null;
  /** The program's update time when this was logged; a later update replaces it. */
  basis: number | null;
}

export interface Decline {
  id: string;
  programId: string;
  at: number;
  by: string;
  reason: DeclineReason;
  rule: string | null;
  /** The logged referral this decline closed, if there was one. */
  referralId: string | null;
}

export interface Board {
  facilities: Facility[];
  availability: Record<string, Availability | undefined>;
  /** Every referral logged by anyone at the viewer's organization, newest first. */
  referrals: Referral[];
  viewer: Viewer;
  /** true while the counts are made up. */
  sample: boolean;
}

/** The one place the screens get data from. The back end replaces this, not the screens. */
export interface BoardSource {
  getBoard(): Promise<Board>;
  /** Every count change, newest first. */
  getActivity(): Promise<Change[]>;
  logReferral(r: { programId: string; space: Space; searchMs: number | null }): Promise<Board>;
  /** Logged by mistake. Gives the space back. */
  cancelReferral(id: string): Promise<Board>;
  /** Marks how a referral ended. Admitted keeps the space taken. A no-show gives it back. */
  markOutcome(o: { referralId: string; outcome: Outcome }): Promise<Board>;
  /** Takes an outcome, a decline or a cancel back, so the referral is waiting again. */
  reopenReferral(id: string): Promise<Board>;
  logDecline(d: {
    programId: string;
    space: Space;
    reason: DeclineReason;
    rule: string | null;
    referralId?: string;
  }): Promise<Board>;
  reportCount(c: {
    programId: string;
    counts: { space: Space; open: number }[];
    note: string;
  }): Promise<Board>;
  /**
   * Takes back the last thing this person saved, when that was a referral, a decline or a count:
   * the counts, the referral list and the activity log go back to how they were.
   * Does nothing when there is nothing to take back, or when something else was saved since.
   */
  undoLast(): Promise<Board>;
}
