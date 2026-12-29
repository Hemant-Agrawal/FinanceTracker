import type { Day, LoansPage, Prepayment, PrepaymentAnswer, SpaceFilter } from '@richebutler/contract';
import type { Actor } from '@/core/actor';
import { isLoan } from '@/core/asset-kinds';
import { listAssets } from '@/core/assets';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { spareMoney } from '@/core/forecast';
import { payOff, prepay } from '@/core/loan-math';
import { addMonths } from '@/core/schedule';
import type { Queryable } from '@/db/client';

/** Every open loan with what it still costs, the dearest first, because extra money saves most there. */
export async function listLoans(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<LoansPage> {
  await requireFeature(db, 'investments');
  const loans = (await listAssets(db, actor, filter))
    .filter(item => isLoan(item.kind) && !item.closedOn && item.value < 0)
    .map(({ accountId, name, spaceId, kind, provider, value, valueDate, rate, monthly }) => {
      const owed = -value;
      const plan = rate === null || !monthly ? null : payOff({ owed, rate, emi: monthly });
      return {
        accountId,
        name,
        spaceId,
        kind,
        provider,
        owed,
        valueDate,
        rate,
        emi: monthly,
        plan,
        endsOn: plan && addMonths(today, plan.months),
      };
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || a.owed - b.owed || a.name.localeCompare(b.name));
  return { loans, spare: loans.length === 0 ? [] : await spareMoney(db, actor, filter, today) };
}

/** Months to compare with paying now. */
const LATER = [0, 3, 6, 12, 24];

export async function checkPrepayment(
  db: Queryable,
  actor: Actor,
  accountId: string,
  today: Day,
  input: Prepayment
): Promise<PrepaymentAnswer> {
  const loan = (await listLoans(db, actor, 'all', today)).loans.find(item => item.accountId === accountId);
  if (!loan) throw new CoreError('missing', 'Loan not found.');
  if (loan.rate === null || !loan.emi) throw new CoreError('invalid', 'Enter the rate and the EMI of this loan first.');
  if (!loan.plan) throw new CoreError('invalid', 'The EMI does not cover the interest, so this loan never ends.');
  if (input.once === 0 && input.monthly === 0) throw new CoreError('invalid', 'Enter an amount above zero.');
  if (input.once > loan.owed) throw new CoreError('invalid', 'That is more than you still owe.');
  if (input.afterMonths >= loan.plan.months) throw new CoreError('invalid', 'The loan has ended by then.');
  if (input.keep === 'end' && input.monthly > 0) {
    throw new CoreError('invalid', 'Paying more each month always ends the loan sooner.');
  }
  const own = { owed: loan.owed, rate: loan.rate, emi: loan.emi };
  const result = prepay(own, input)!;
  const months = input.once > 0 ? LATER.filter(month => month < loan.plan!.months) : [];
  return {
    result,
    later: months.map(afterMonths => ({ afterMonths, saved: prepay(own, { ...input, afterMonths })!.saved })),
  };
}
