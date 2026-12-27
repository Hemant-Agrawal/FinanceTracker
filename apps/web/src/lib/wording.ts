import type { Transaction } from '@financetracker/contract';

/** Shared money sits in accounts nobody made by hand, so it gets words that say what happened. */
export function accountOf(row: Transaction): string {
  if (row.acrossSpaces && row.type === 'expense') return `Paid by ${row.addedByName}`;
  return row.split && row.type === 'expense' ? 'Your share' : row.account;
}

export function categoryOf(row: Transaction): string {
  if (row.refundOf) return `Refund, ${row.category}`;
  if (row.parts) return `${row.category} and ${row.parts.length - 1} more`;
  if (row.type !== 'transfer') return row.category;
  if (row.family) return `Paid for ${row.family}`;
  // Only the side that left your own account. A payment you received reads as moved money.
  return row.split && row.category.startsWith('Splitting: ') ? 'Paid, then split' : row.category;
}
