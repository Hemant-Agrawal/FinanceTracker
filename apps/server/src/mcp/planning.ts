import type { Account, BankFindingKind, Paise } from '@richebutler/contract';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult, ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { Actor } from '@/core/actor';
import { checkBanks } from '@/core/bank-check';
import { day } from '@/core/day';
import { checkPurchase, getCalendar } from '@/core/forecast';
import { checkPrepayment, listLoans } from '@/core/loans';
import { bestCards, listRewards } from '@/core/rewards';
import { listStandings } from '@/core/splitting';
import type { Database } from '@/db/client';

const FINDINGS: Record<BankFindingKind, string> = {
  charge: 'fee or penalty of the bank',
  double: 'the same payment twice within a day',
  dearer: 'a monthly payment that went up',
  interest: 'less savings interest than the rate gives',
  loan: 'more is owed than the payments and the rate explain',
  maturity: 'a deposit paid out less than expected, which can be tax',
  reward: 'less cashback or points than the rates give',
};

interface Parts {
  db: Database;
  actor: Actor;
  today: () => string;
  read: ToolAnnotations;
  answer: (run: () => Promise<unknown>) => Promise<CallToolResult>;
  spaceFilter: (name: string | undefined) => Promise<string>;
  findAccount: (name: string, space?: string) => Promise<Account>;
  toRupees: (paise: Paise) => string;
  toPaise: (value: string | number) => Paise;
  inputs: { space: z.ZodType<string | undefined>; account: z.ZodString; amount: z.ZodType<string | number> };
}

/** Looking ahead, loans, cards, and what a bank may have got wrong. All of it only reads. */
export function registerPlanningTools(server: McpServer, parts: Parts): void {
  const { db, actor, today, read, answer, spaceFilter, findAccount, toRupees, toPaise, inputs } = parts;
  const { space, account, amount } = inputs;
  const point = ({ date, balance }: { date: string; balance: Paise }) => ({ date, balance: toRupees(balance) });

  server.registerTool(
    'get_forecast',
    {
      title: 'Look ahead',
      description:
        'What bank and cash accounts are expected to hold in the next 60 days, from bills, SIPs, EMIs, expected income and usual spending. Says which account would run short, when and why. An estimate.',
      inputSchema: {
        space,
        usual_spending: z.boolean().default(true).describe('false counts only what is planned'),
      },
      annotations: read,
    },
    input =>
      answer(async () => {
        const now = today();
        const data = await getCalendar(db, actor, {
          space: await spaceFilter(input.space),
          month: now.slice(0, 7),
          today: now,
          everyday: input.usual_spending,
        });
        return {
          until: data.ahead.at(-1)!.date,
          lowest: data.lowest ? point(data.lowest) : 'there is no bank account or cash',
          usual_spending_each_day: toRupees(data.everyday),
          runs_short: data.short.map(item => ({
            account: item.name,
            on: item.date,
            by: toRupees(item.by),
            because_of: item.because ?? 'usual spending',
          })),
          // One a week is enough to see where it goes.
          balances: data.ahead.filter((_, index) => index % 7 === 0).map(point),
        };
      })
  );

  server.registerTool(
    'can_i_afford',
    {
      title: 'Try a purchase',
      description:
        'Whether a bank account or cash could take a purchase next to all bills, income and usual spending, and if not, from which day on. Nothing is written down. For a credit card, use the account it is paid from.',
      inputSchema: {
        amount,
        account: account.describe('Bank account or cash it is paid from'),
        date: day.optional().describe('Leave out for today'),
        months: z.number().int().min(1).max(12).default(1).describe('More than 1 for equal monthly parts'),
        space,
      },
      annotations: read,
    },
    input =>
      answer(async () => {
        const { id } = await findAccount(input.account, input.space);
        const date = input.date ?? today();
        const { months } = input;
        const paise = toPaise(input.amount);
        const found = await checkPurchase(db, actor, { accountId: id, amount: paise, date, months, today: today() });
        return {
          account: found.account,
          fits: found.fits,
          lowest_without_it: point(found.before),
          lowest_with_it: point(found.after),
          would_fit_from: found.fitsFrom ?? undefined,
          looked_until: found.until,
        };
      })
  );

  server.registerTool(
    'best_card',
    {
      title: 'Find the best card',
      description:
        'Which credit card gives the most back for one payment, after what its limits still allow. Uses rates the person entered. Cards without rates are missing.',
      inputSchema: {
        amount,
        shop: z.string().max(200).default('').describe('Name of the shop'),
        category: z.string().max(80).default('').describe('A name from list_categories'),
        space,
      },
      annotations: read,
    },
    input =>
      answer(async () => {
        const query = { today: today(), category: input.category, text: input.shop, amount: toPaise(input.amount) };
        const offers = await bestCards(db, actor, { space: await spaceFilter(input.space), ...query });
        return offers.map(item => ({
          card: item.account,
          gives_back: toRupees(item.worth),
          ...(item.kind === 'points' && { points: item.earned }),
          rate_used: item.label,
        }));
      })
  );

  server.registerTool(
    'list_card_rewards',
    {
      title: 'List card rewards',
      description: 'Cashback and points of each credit card in this statement and the last, and points that expire.',
      inputSchema: { space },
      annotations: read,
    },
    input =>
      answer(async () =>
        (await listRewards(db, actor, await spaceFilter(input.space), today())).map(item => ({
          card: item.account,
          kind: item.plan?.kind ?? 'no rates entered yet',
          ...(item.now && {
            this_statement: {
              from: item.now.from,
              to: item.now.to,
              spent: toRupees(item.now.spent),
              worth: toRupees(item.now.worth),
            },
          }),
          ...(item.points && {
            points: item.points.balance,
            points_worth: toRupees(item.points.worth),
            next_to_expire: item.points.next ?? undefined,
          }),
        }))
      )
  );

  server.registerTool(
    'check_bank',
    {
      title: 'Check the bank',
      description:
        'Things worth asking a bank or shop about: fees, double payments, monthly payments that went up, too little interest or cashback, and loans that do not add up. Hints, not proof, because records can be incomplete.',
      inputSchema: { space },
      annotations: read,
    },
    input =>
      answer(async () => {
        const data = await checkBanks(db, actor, await spaceFilter(input.space), today());
        return {
          payments_looked_at: data.looked,
          findings: data.findings
            .filter(item => !item.done)
            .slice(0, 100)
            .map(item => ({
              what: FINDINGS[item.kind],
              name: item.name,
              account: item.account,
              date: item.date,
              amount: toRupees(item.amount),
              ...(item.expected !== null && { expected: toRupees(item.expected) }),
              ...(item.actual !== null && { actual: toRupees(item.actual) }),
            })),
          savings_accounts: data.savings.map(item => ({
            account: item.account,
            rate_percent: item.rate === null ? 'not entered' : item.rate / 100,
            really_paid_percent: item.paid ? item.paid.rate / 100 : 'not known yet',
          })),
        };
      })
  );

  server.registerTool(
    'list_loans',
    {
      title: 'List loans',
      description:
        'Loans with what is owed, rate, EMI, payments and interest still to come. Dearest first. Also what each bank account could spare now without running dry.',
      inputSchema: { space },
      annotations: read,
    },
    input =>
      answer(async () => {
        const data = await listLoans(db, actor, await spaceFilter(input.space), today());
        return {
          loans: data.loans.map(item => ({
            name: item.name,
            owed: toRupees(item.owed),
            rate_percent: item.rate === null ? 'not entered' : item.rate / 100,
            emi: item.emi === null ? 'not entered' : toRupees(item.emi),
            payments_left: item.plan?.months ?? 'not known',
            interest_still_to_pay: item.plan ? toRupees(item.plan.interest) : 'not known',
            ends_on: item.endsOn ?? undefined,
          })),
          could_be_spared: data.spare.map(item => ({ account: item.account, amount: toRupees(item.amount) })),
        };
      })
  );

  server.registerTool(
    'try_prepayment',
    {
      title: 'Try a loan prepayment',
      description:
        'What paying extra into a loan would save, now and when waiting longer. Nothing is written down. Tax benefits of a loan are not counted.',
      inputSchema: {
        loan: account.describe('Name of the loan, as given by list_loans'),
        extra_once: amount.optional().describe('One extra payment in rupees'),
        extra_each_month: amount.optional().describe('Extra with every EMI in rupees'),
        after_months: z.number().int().min(0).max(599).default(0).describe('0 for now'),
        keep: z.enum(['emi', 'end']).default('emi').describe('emi ends the loan sooner. end makes the EMI smaller'),
        fee_percent: z.number().min(0).max(10).default(0).describe('What the lender charges on the extra payment'),
        space,
      },
      annotations: read,
    },
    input =>
      answer(async () => {
        const { id } = await findAccount(input.loan, input.space);
        const { result, later } = await checkPrepayment(db, actor, id, today(), {
          once: input.extra_once === undefined ? 0 : toPaise(input.extra_once),
          monthly: input.extra_each_month === undefined ? 0 : toPaise(input.extra_each_month),
          afterMonths: input.after_months,
          keep: input.keep,
          feeRate: Math.round(input.fee_percent * 100),
        });
        return {
          interest_saved: toRupees(result.saved),
          months_sooner: result.monthsSaved,
          payments_left: { now: result.now.months, then: result.then.months },
          interest_left: { now: toRupees(result.now.interest), then: toRupees(result.then.interest) },
          emi_then: toRupees(result.emi),
          fee: toRupees(result.fee),
          saved_when_paid_later: later.map(item => ({ after_months: item.afterMonths, saved: toRupees(item.saved) })),
        };
      })
  );

  server.registerTool(
    'who_owes_whom',
    {
      title: 'Who owes whom',
      description:
        'Where the person stands with each friend over all shared expenses. Only the total with each one, not the groups or what was shared.',
      inputSchema: {},
      annotations: read,
    },
    () =>
      answer(async () =>
        (await listStandings(db, actor)).map(item => ({
          friend: item.name,
          [item.balance > 0 ? 'owes_the_person' : 'is_owed_by_the_person']: toRupees(Math.abs(item.balance)),
        }))
      )
  );
}
