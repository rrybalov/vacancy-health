import { FAIR_ORDER } from '../../lib/filters';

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
    'Who they take',
    'The box on a card is who the facility takes as a whole. Select a program’s name to see who that program takes. It starts closed. Anything nobody has confirmed is named in one line at the end, so ask the program about those.',
  ],
  [
    'Requires and Takes',
    'The first two lines under a program’s name. They are what the standard LOCA criteria say about its level of care. A program may have its own rules, so ask when you call.',
  ],
  [
    'Male and female',
    'Bed counts are split by sex. Sex not given means the program reported one total. Outpatient slots go to anyone the program takes.',
  ],
  [
    'Order of results',
    'Open first, then unknown or aging, then full. Inside each group the most recently updated comes first. Sort changes it to closest, most open beds, or most recently updated.',
  ],
  ...(FAIR_ORDER
    ? ([
        [
          'Fair order',
          'Keeps the three groups and shuffles each one for every search, so large and small providers get the same chance to be seen.',
        ],
      ] as [string, string][])
    : []),
  [
    'Cards stay put',
    'A card never moves while you are on the board. When a count changes, the card shows the new count where it is, even if it no longer fits your search. A line under Sort then says the board has changed since your search, and Update list runs the search again. Changing a filter does the same.',
  ],
  [
    'Filters on a phone',
    'Pick your filters, then press Show facilities. The filter box folds to one row that names what is on, so the results start near the top. Press that row to change the filters. Clear all, new client opens them again.',
  ],
  [
    'Location',
    'Enter an address or ZIP code, or use your location. The closest places come first, within 10 miles unless you change the distance. Miles are straight-line. A typed address stays in this browser.',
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
    'Referral outcome',
    'On the Referrals screen, mark what happened: Admitted, No-show or Program declined. Admitted keeps the space taken. The others give it back, and so does Cancel referral. Undo reopens the referral.',
  ],
  [
    'Referrals',
    'Lists every referral logged by anyone at your organization, so a shift can pick up where the last one stopped. Anyone there can mark the outcome. Choose Me to see only yours.',
  ],
  [
    'Search time',
    'The board times each search, from the first thing you do on the board to the moment you log the referral. A break of 30 minutes starts a new search. It is kept with the referral and holds nothing about the client.',
  ],
  [
    'Report a count',
    'Heard a number by phone? Enter it. The program’s own next update replaces it.',
  ],
  [
    'Undo',
    'After you log a referral, a decline or a count, the message at the bottom of the screen has Undo. Ctrl+Z, or Cmd+Z on a Mac, does the same while the message is showing. The message goes away after a few seconds, but the facility’s card keeps its own Undo until you save something else. After that, cancel a referral on the Referrals screen, or report the count again. "Clear all, new client" can be put back the same way while its message is showing.',
  ],
  [
    'Map',
    'Select a pin to find its card in the list. Select an empty spot to center the map there. Zoom with + and −, or with the arrow, + and − keys when the map has the keyboard.',
  ],
  [
    'Client information',
    'Never enter any. The board has no place for names or notes about a client.',
  ],
];
