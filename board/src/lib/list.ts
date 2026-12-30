/** Adds the value when it's missing and removes it when it's there, for multi-select filters. */
export const toggled = <T>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
