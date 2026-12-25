import type { Debt, Paise, SplitInput } from '@financetracker/contract';
import { CoreError } from '@/core/errors';

export interface Share {
  personId: string;
  amount: Paise;
}

/** Works out what each person's part is. The parts always add up to the amount, to the last paisa. */
export function splitAmount(amount: Paise, split: SplitInput): Share[] {
  const ids = split.type === 'equal' ? split.personIds : split.parts.map(part => part.personId);
  if (ids.length === 0) throw new CoreError('invalid', 'Choose who shares this.');
  if (new Set(ids).size < ids.length) throw new CoreError('invalid', 'Someone is listed twice.');

  if (split.type === 'exact') {
    const total = split.parts.reduce((sum, part) => sum + part.value, 0);
    if (split.parts.some(part => part.value < 0)) throw new CoreError('invalid', 'A share cannot be below zero.');
    if (total !== amount) throw new CoreError('invalid', 'The shares do not add up to the amount.');
    return split.parts.map(part => ({ personId: part.personId, amount: part.value })).filter(share => share.amount > 0);
  }

  const parts = split.type === 'equal' ? ids.map(personId => ({ personId, value: 1 })) : split.parts;
  if (parts.some(part => part.value < 0)) throw new CoreError('invalid', 'A share cannot be below zero.');
  const whole = parts.reduce((sum, part) => sum + part.value, 0);
  if (whole === 0) throw new CoreError('invalid', 'Give at least one person a part.');
  const shares = parts
    .filter(part => part.value > 0)
    .map(part => ({ personId: part.personId, amount: Math.floor((amount * part.value) / whole) }));
  // Paise that cannot be split go to the first people, one each.
  let left = amount - shares.reduce((sum, share) => sum + share.amount, 0);
  for (const share of shares) {
    if (left <= 0) break;
    share.amount += 1;
    left -= 1;
  }
  return shares.filter(share => share.amount > 0);
}

/** Few payments that settle everything: whoever owes most pays whoever is owed most, until nothing is left. */
export function settle(balances: { personId: string; balance: Paise }[]): Debt[] {
  const open = balances.map(item => ({ ...item })).sort((a, b) => a.personId.localeCompare(b.personId));
  const debts: Debt[] = [];
  for (;;) {
    const from = open.reduce((least, item) => (item.balance < least.balance ? item : least), open[0]!);
    const to = open.reduce((most, item) => (item.balance > most.balance ? item : most), open[0]!);
    if (!from || from.balance >= 0 || to.balance <= 0) return debts;
    const amount = Math.min(-from.balance, to.balance);
    debts.push({ from: from.personId, to: to.personId, amount });
    from.balance += amount;
    to.balance -= amount;
  }
}
