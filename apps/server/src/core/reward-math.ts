import type { Day, Paise, RewardPlan, RewardRate, RewardRule } from '@richebutler/contract';
import { addDays, addMonths, endOfMonth } from '@/core/schedule';

// How a card's rewards are worked out. Nothing of it is stored, so a payment that is added, changed or deleted later
// always counts correctly. Banks round and time things their own way, so this is an estimate.

/** One payment by card. Below zero when money came back. */
export interface Spend {
  date: Day;
  /** The description and what the bank wrote. */
  text: string;
  category: string;
  amount: Paise;
  /** The transaction it is a part of. */
  id?: string;
}

/** The statement a day belongs to: from the day after one statement until the day of the next. */
export function cycleOf(day: Day, statementDay: number | null): { from: Day; to: Day } {
  const ending = (month: Day): Day => {
    const last = endOfMonth(month);
    const wanted = `${month.slice(0, 7)}-${String(statementDay ?? 31).padStart(2, '0')}`;
    // Shorter months end earlier.
    return wanted < last ? wanted : last;
  };
  const first = `${day.slice(0, 7)}-01`;
  const own = ending(first);
  const to = day <= own ? own : ending(addMonths(first, 1));
  return { from: addDays(ending(addMonths(`${to.slice(0, 7)}-01`, -1)), 1), to };
}

export function previousCycle(cycle: { from: Day }, statementDay: number | null): { from: Day; to: Day } {
  return cycleOf(addDays(cycle.from, -1), statementDay);
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A shop is more exact than a category, and a longer text more exact than a short one. */
export function ruleFor(rules: RewardRule[], spend: Pick<Spend, 'text' | 'category'>): RewardRule | null {
  const text = spend.text.toLowerCase();
  let best: { rule: RewardRule; length: number } | null = null;
  for (const rule of rules) {
    for (const part of rule.texts) {
      if (part && text.includes(part.toLowerCase()) && part.length > (best?.length ?? 0))
        best = { rule, length: part.length };
    }
  }
  return best?.rule ?? rules.find(rule => rule.categories.some(name => same(name, spend.category))) ?? null;
}

/** Points are only given for whole steps, such as every ₹150. Cashback is cut to whole paise. */
function rewardOf(amount: Paise, { earn, per }: RewardRate, kind: RewardPlan['kind']): number {
  const size = Math.abs(amount);
  // BigInt, because a large payment times a rate can be more than a number holds exactly.
  const reward =
    kind === 'points' ? Math.floor(size / per) * earn : Number((BigInt(size) * BigInt(earn)) / BigInt(per));
  return amount < 0 ? 0 - reward : reward;
}

export const BASE_LABEL = 'Everything else';

export interface Earned {
  spent: Paise;
  earned: number;
  lost: number;
  parts: { label: string; spent: Paise; earned: number; cap: number | null }[];
  /** What each payment gave, after all limits. Together they are `earned`. */
  each: { spend: Spend; earned: number }[];
}

/** Goes through the payments of one statement in order, so that caps are used up as they are at the bank. */
export function earnedIn(plan: RewardPlan, spends: Spend[]): Earned {
  const base = { label: BASE_LABEL, spent: 0, earned: 0, cap: null as number | null };
  const parts = new Map(plan.rules.map(rule => [rule, { label: rule.label, spent: 0, earned: 0, cap: rule.cap }]));
  const each: Earned['each'] = [];
  let lost = 0;
  let running = 0;
  const limit = (value: number) => (plan.cap === null ? value : Math.min(value, plan.cap));
  const note = (spend: Spend, given: number) => {
    // The limit of the whole card is used up by the first payments.
    each.push({ spend, earned: limit(running + given) - limit(running) });
    running += given;
  };
  for (const spend of [...spends].sort((a, b) => a.date.localeCompare(b.date))) {
    const rule = ruleFor(plan.rules, spend);
    const part = rule ? parts.get(rule)! : base;
    part.spent += spend.amount;
    const reward = rewardOf(spend.amount, rule ?? plan, plan.kind);
    const room = part.cap === null ? Infinity : Math.max(0, part.cap - part.earned);
    const given = Math.min(reward, room);
    part.earned += given;
    if (given === reward) {
      note(spend, given);
      continue;
    }
    if (rule!.baseAfterCap) {
      // Only the part of the payment above the cap earns the usual rate.
      const above = Math.round((spend.amount * (reward - given)) / reward);
      const rest = Math.min(rewardOf(above, plan, plan.kind), reward - given);
      base.earned += rest;
      lost += reward - given - rest;
      note(spend, given + rest);
    } else {
      lost += reward - given;
      note(spend, given);
    }
  }
  const all = [...parts.values(), base];
  const total = all.reduce((sum, part) => sum + part.earned, 0);
  const earned = plan.cap === null ? total : Math.min(total, plan.cap);
  return {
    spent: all.reduce((sum, part) => sum + part.spent, 0),
    earned,
    lost: lost + total - earned,
    parts: all.filter(part => part.spent !== 0 || part.earned !== 0),
    each,
  };
}

/** In rupees. Points without a value are worth nothing known. */
export const worthOf = (amount: number, { kind, pointValue }: Pick<RewardPlan, 'kind' | 'pointValue'>): Paise =>
  kind === 'cashback' ? amount : Math.floor((amount * (pointValue ?? 0)) / 100);

export interface PointEntry {
  date: Day;
  kind: 'received' | 'used';
  amount: number;
  expiresOn: Day | null;
}

/** Points that are left, by the day they expire. Used ones are taken from those that expire first. */
export function pointsLeft(
  entries: PointEntry[],
  today: Day
): { left: { amount: number; on: Day | null }[]; short: boolean } {
  const lots: { from: Day; on: Day | null; amount: number }[] = [];
  let short = false;
  const ordered = [...entries].sort(
    (a, b) => a.date.localeCompare(b.date) || Number(a.kind === 'used') - Number(b.kind === 'used')
  );
  for (const { date, kind, amount, expiresOn } of ordered) {
    if (kind === 'received') {
      lots.push({ from: date, on: expiresOn, amount });
      lots.sort((a, b) => (a.on ?? '9999').localeCompare(b.on ?? '9999'));
      continue;
    }
    let rest = amount;
    for (const lot of lots) {
      if (lot.on !== null && lot.on < date) continue;
      const taken = Math.min(rest, lot.amount);
      lot.amount -= taken;
      rest -= taken;
    }
    if (rest > 0) short = true;
  }
  return {
    left: lots
      .filter(lot => lot.amount > 0 && (lot.on === null || lot.on >= today))
      .map(({ amount, on }) => ({ amount, on })),
    short,
  };
}
