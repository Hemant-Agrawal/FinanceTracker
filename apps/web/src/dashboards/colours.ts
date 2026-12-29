import { createContext, use, useCallback } from 'react';

/** Checked for colour blindness in this order, on the surfaces of both themes. See --series-1 to --series-8. */
const SLOTS = 8;
export const OTHER = 'Other';

/**
 * The place in the palette for each of some names. It comes from the order of `all`, not from the amounts, so "Travel"
 * has one colour on the whole page and keeps it when the numbers change. Two that would get the same one are told apart.
 */
export function slotsOf(names: string[], all: string[]): Map<string, number> {
  const known = [...new Set([...all, ...names])].sort((a, b) => a.localeCompare(b));
  const slots = new Map<string, number>();
  const taken = new Set<number>();
  for (const name of known) {
    if (name === OTHER || !names.includes(name) || taken.size === SLOTS) continue;
    let slot = known.indexOf(name) % SLOTS;
    while (taken.has(slot)) slot = (slot + 1) % SLOTS;
    taken.add(slot);
    slots.set(name, slot);
  }
  return slots;
}

/** Every category the page can show, whether a card has it or not. */
const NamesContext = createContext<string[]>([]);
export const ColourNames = NamesContext.Provider;

/** The CSS variable for one of several names. What is left over is grey, and a single one is the accent colour. */
export function useColours(names: string[]): (name: string) => string {
  const all = use(NamesContext);
  const key = names.join('\n');
  return useCallback(
    (name: string) => {
      const list = key.split('\n');
      if (list.length < 2) return '--accent';
      const slot = slotsOf(list, all).get(name);
      return slot === undefined ? '--field-line' : `--series-${slot + 1}`;
    },
    [key, all]
  );
}
