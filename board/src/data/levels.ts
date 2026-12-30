export type LevelCode =
  | 'ASSESS' | 'OBOT' | 'OTP' | '1.0' | '1-WM' | '2.1' | '2.5' | '3.1' | '3.5' | '3.7' | '3.7-WM' | '4.0' | '4-WM' | 'RH' | 'SHELTER';

export type BedType = 'detox' | 'residential' | 'partial' | 'outpatient' | 'moud' | 'housing' | 'shelter' | 'assessment';

export interface Level {
  code: LevelCode;
  name: string;
  /** Shown next to the name for people who work in ASAM levels. */
  asam: string | null;
  type: BedType;
  unit: 'bed' | 'intake';
  /** Hours before a count turns "aging". Past twice this, it shows Unknown. */
  windowHours: number;
}

const DAY = 24;
const list: Level[] = [
  { code: '4-WM', name: 'Hospital detox', asam: '4-WM', type: 'detox', unit: 'bed', windowHours: 12 },
  { code: '3.7-WM', name: 'Residential detox', asam: '3.7-WM', type: 'detox', unit: 'bed', windowHours: 12 },
  { code: '1-WM', name: 'Outpatient detox', asam: '1-WM', type: 'detox', unit: 'intake', windowHours: 12 },
  { code: '4.0', name: 'Hospital inpatient', asam: '4.0', type: 'residential', unit: 'bed', windowHours: DAY },
  { code: '3.7', name: 'Medically monitored residential', asam: '3.7', type: 'residential', unit: 'bed', windowHours: DAY },
  { code: '3.5', name: 'Residential rehab', asam: '3.5', type: 'residential', unit: 'bed', windowHours: DAY },
  { code: '3.1', name: 'Halfway house', asam: '3.1', type: 'residential', unit: 'bed', windowHours: DAY },
  { code: '2.5', name: 'Partial hospitalization', asam: '2.5', type: 'partial', unit: 'intake', windowHours: 7 * DAY },
  { code: '2.1', name: 'Intensive outpatient', asam: '2.1', type: 'partial', unit: 'intake', windowHours: 7 * DAY },
  { code: '1.0', name: 'Outpatient', asam: '1.0', type: 'outpatient', unit: 'intake', windowHours: 7 * DAY },
  { code: 'OTP', name: 'Methadone clinic', asam: 'OTP', type: 'moud', unit: 'intake', windowHours: 7 * DAY },
  { code: 'OBOT', name: 'Office-based medication', asam: 'OBOT', type: 'moud', unit: 'intake', windowHours: 7 * DAY },
  { code: 'RH', name: 'Recovery housing', asam: null, type: 'housing', unit: 'bed', windowHours: DAY },
  { code: 'SHELTER', name: 'Shelter', asam: null, type: 'shelter', unit: 'bed', windowHours: DAY },
  { code: 'ASSESS', name: 'Level of care assessment', asam: 'LOCA', type: 'assessment', unit: 'intake', windowHours: 7 * DAY },
];

export const LEVELS = list;
export const LEVEL = Object.fromEntries(list.map((l) => [l.code, l])) as Record<LevelCode, Level>;
export const levelOrder = (code: LevelCode) => list.findIndex((l) => l.code === code);

export const BED_TYPES: { value: BedType; label: string }[] = [
  { value: 'detox', label: 'Detox' },
  { value: 'residential', label: 'Residential' },
  { value: 'partial', label: 'Partial and IOP' },
  { value: 'outpatient', label: 'Outpatient' },
  { value: 'moud', label: 'MOUD' },
  { value: 'housing', label: 'Recovery housing' },
  { value: 'shelter', label: 'Shelter' },
  { value: 'assessment', label: 'Assessment' },
];
