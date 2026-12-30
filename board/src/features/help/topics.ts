/** The Help screen's text. Each entry is [term, what it means]. Edit, add or reorder freely. */
export const HELP_TOPICS: [string, string][] = [
  ['Open', 'The program said it has room. A number shows when it gave one.'],
  ['Full', 'The program said it has no room.'],
  [
    'Unknown',
    'Nothing heard for twice the usual update window. The last known value stays in gray. Call to check.',
  ],
  [
    'Aging',
    'An update is due. Windows: 12 hours for detox, 24 hours for residential, housing and shelters, 7 days for outpatient and MOUD, 4 hours for a count a caseworker reported.',
  ],
  [
    'Possible match',
    'Fits your filters, but nobody has confirmed one of them. The row names what to ask.',
  ],
  [
    'Requires and Takes',
    'What the standard LOCA criteria say about each level of care. A program may have its own rules, so ask when you call.',
  ],
  [
    'Male and female',
    'Bed counts are split by sex. Sex not given means the program reported one total. Outpatient slots go to anyone the program takes.',
  ],
  ['Admission rules', 'Select a program’s name to see who it takes.'],
  [
    'Fair order',
    'Open first, then unknown or aging, then full. Each group is shuffled for every search.',
  ],
  [
    'Out-of-county sites',
    'Residential and detox sites in the county’s network show by default. Change it under More filters.',
  ],
  [
    'Log referral',
    'After you call or use the program’s website, log it. One space comes off the count until the program’s next update. Nothing is sent to the program.',
  ],
  ['Log decline', 'Pick why the program said no. Choosing Full sets that space to Full.'],
  [
    'Report a count',
    'Heard a number by phone? Enter it. The program’s own next update replaces it.',
  ],
  [
    'Client information',
    'Never enter any. The board has no place for names or notes about a client.',
  ],
];
