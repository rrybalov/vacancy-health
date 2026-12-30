export type LevelCode =
  | 'ASSESS'
  | 'OBOT'
  | 'OTP'
  | '1.0'
  | '1-WM'
  | '2.1'
  | '2.5'
  | '3.1'
  | '3.5'
  | '3.7'
  | '3.7-WM'
  | '4.0'
  | '4-WM'
  | 'RH'
  | 'SHELTER';

export type BedType =
  | 'detox'
  | 'residential'
  | 'partial'
  | 'outpatient'
  | 'moud'
  | 'housing'
  | 'shelter'
  | 'assessment';

export interface Level {
  code: LevelCode;
  name: string;
  /** The LOCA level, written the way caseworkers write it. */
  asam: string | null;
  type: BedType;
  unit: 'bed' | 'intake';
  /** Hours before a count turns "aging". Past twice this, it shows Unknown. */
  windowHours: number;
}

const DAY = 24;
const list: Level[] = [
  {
    code: '4-WM',
    name: 'Hospital detox',
    asam: 'WM 4',
    type: 'detox',
    unit: 'bed',
    windowHours: 12,
  },
  {
    code: '3.7-WM',
    name: 'Residential detox',
    asam: 'WM 3.7',
    type: 'detox',
    unit: 'bed',
    windowHours: 12,
  },
  {
    code: '1-WM',
    name: 'Outpatient detox',
    asam: 'WM 1',
    type: 'detox',
    unit: 'intake',
    windowHours: 12,
  },
  {
    code: '4.0',
    name: 'Hospital rehab',
    asam: '4',
    type: 'residential',
    unit: 'bed',
    windowHours: DAY,
  },
  {
    code: '3.7',
    name: 'Medically monitored residential',
    asam: '3.7',
    type: 'residential',
    unit: 'bed',
    windowHours: DAY,
  },
  {
    code: '3.5',
    name: 'Residential rehab',
    asam: '3.5',
    type: 'residential',
    unit: 'bed',
    windowHours: DAY,
  },
  {
    code: '3.1',
    name: 'Halfway house',
    asam: '3.1',
    type: 'residential',
    unit: 'bed',
    windowHours: DAY,
  },
  {
    code: '2.5',
    name: 'Partial hospitalization',
    asam: '2.5',
    type: 'partial',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
  {
    code: '2.1',
    name: 'Intensive outpatient',
    asam: '2.1',
    type: 'partial',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
  {
    code: '1.0',
    name: 'Outpatient',
    asam: '1',
    type: 'outpatient',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
  {
    code: 'OTP',
    name: 'Methadone clinic',
    asam: 'OTP',
    type: 'moud',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
  {
    code: 'OBOT',
    name: 'Office-based medication',
    asam: 'OBOT',
    type: 'moud',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
  {
    code: 'RH',
    name: 'Recovery housing',
    asam: null,
    type: 'housing',
    unit: 'bed',
    windowHours: DAY,
  },
  { code: 'SHELTER', name: 'Shelter', asam: null, type: 'shelter', unit: 'bed', windowHours: DAY },
  {
    code: 'ASSESS',
    name: 'Level of care assessment',
    asam: 'LOCA',
    type: 'assessment',
    unit: 'intake',
    windowHours: 7 * DAY,
  },
];

export const LEVELS = list;
export const LEVEL = Object.fromEntries(list.map((l) => [l.code, l])) as Record<LevelCode, Level>;
export const levelOrder = (code: LevelCode) => list.findIndex((l) => l.code === code);

/**
 * Who each level is meant for, and what has to be true first. This is the standard ASAM placement guidance that a LOCA
 * uses, not any one program's rules. A program's own rules replace it once providers can enter them.
 * Sources: PA DDAP's ASAM and withdrawal management guidance, LA County's ASAM dimension chart, 42 CFR 8.12(e) for methadone.
 */
export const PLACEMENT: Record<LevelCode, { takes: string; requires: string | null }> = {
  '4-WM': {
    takes: 'people who need medical stabilization',
    requires: 'severe, unstable withdrawal',
  },
  '3.7-WM': {
    takes: 'people who need 24-hour nursing to get through withdrawal',
    requires: 'severe withdrawal that doesn’t need a hospital',
  },
  '1-WM': {
    takes: 'people who can detox at home with check-ins',
    requires: 'mild withdrawal',
  },
  '4.0': {
    takes: 'people who need medical stabilization',
    requires: 'already through detox, relapsed, and needs medical treatment',
  },
  '3.7': {
    takes: 'people who need 24-hour nursing during rehab',
    requires: 'a medical or mental health need that calls for monitoring',
  },
  '3.5': {
    takes: 'people who need 24-hour structure to stay sober',
    requires: 'through detox or low withdrawal risk, medically stable',
  },
  '3.1': {
    takes: 'people who need staffed, sober housing during treatment',
    requires: 'past withdrawal and medically stable',
  },
  '2.5': {
    takes: 'people who live at home and need 20 or more hours a week',
    requires: 'medically stable, no 24-hour care needed',
  },
  '2.1': {
    takes: 'people who live at home and need 9 to 19 hours a week',
    requires: 'medically stable, no 24-hour care needed',
  },
  '1.0': {
    takes: 'people who need under 9 hours a week',
    requires: 'no serious withdrawal risk',
  },
  OTP: {
    takes: 'people who need methadone, with visits up to daily',
    requires: 'moderate to severe opioid use disorder',
  },
  OBOT: {
    takes: 'people who want buprenorphine or naltrexone',
    requires: 'opioid or alcohol use disorder',
  },
  RH: {
    takes: 'people in recovery who need sober housing',
    requires: 'each house sets its own rules, so ask',
  },
  SHELTER: { takes: 'people with nowhere safe to sleep', requires: null },
  ASSESS: { takes: 'people who need a LOCA', requires: null },
};

export const BED_TYPES: { value: BedType; label: string }[] = [
  { value: 'detox', label: 'Detox' },
  { value: 'residential', label: 'Residential' },
  { value: 'partial', label: 'PHP and IOP' },
  { value: 'outpatient', label: 'Outpatient' },
  { value: 'moud', label: 'MOUD' },
  { value: 'housing', label: 'Recovery housing' },
  { value: 'shelter', label: 'Shelter' },
  { value: 'assessment', label: 'Assessment' },
];
