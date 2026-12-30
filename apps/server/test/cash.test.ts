import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Actor } from '@/core/actor';
import { addEntry, createAccount, listAccounts } from '@/core/ledger';
import { balanceAt, lockAccount, setCash } from '@/core/reconcile';
import { createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const TODAY = '2026-12-26';
const cashOf = async (actor: Actor) => (await listAccounts(db, actor, 'all')).filter(item => item.kind === 'cash');

describe('cash', () => {
  it('is there for everyone from the start, and empty', async () => {
    for (const actor of [admin, await createMember(db, admin, 'asha')]) {
      expect(await cashOf(actor)).toMatchObject([{ name: 'Cash', balance: 0, canEdit: true }]);
      // Still asked for a first account, because this one says nothing yet.
      expect((await getToday(db, actor, 'all', TODAY)).accountCount).toBe(0);
    }
    // A family decides itself what it needs.
    await createFamilySpace(db, admin, 'Home');
    expect(await cashOf(admin)).toHaveLength(1);
  });

  it('comes after bank accounts, so it is not chosen by itself for a payment', async () => {
    const actor = await createMember(db, admin, 'ravi');
    await openAccount(db, actor, await privateSpace(db, actor), 'Union Bank');
    expect((await listAccounts(db, actor, 'all')).map(item => item.name)).toEqual(['Union Bank', 'Cash']);
  });

  it('can be counted, also after something was spent from it', async () => {
    const actor = await createMember(db, admin, 'meera');
    const [cash] = await cashOf(actor);
    const spend = { type: 'expense', category: 'Travel', amount: 80_00, date: TODAY, description: 'Auto' } as const;
    await addEntry(db, actor, { ...spend, accountId: cash!.id });
    await setCash(db, actor, cash!.id, 1_500_00);
    expect((await cashOf(actor))[0]!.balance).toBe(1_500_00);
    // Counting is neither income nor spending.
    expect(await getToday(db, actor, 'all', TODAY)).toMatchObject({ income: 0, spent: 80_00, accountCount: 1 });
    // It was in there before the first payment, so the wallet was never below zero.
    expect(await balanceAt(db, actor, cash!.id, '2026-12-25')).toMatchObject({ balance: 1_580_00 });
    expect((await getToday(db, actor, 'all', TODAY)).recent.map(row => [row.type, row.date, row.addedBy])).toEqual([
      ['expense', TODAY, 'user'],
      ['opening', '2026-12-25', 'user'],
    ]);
    await setCash(db, actor, cash!.id, 0);
    expect((await cashOf(actor))[0]!.balance).toBe(0);
  });

  it('refuses other accounts, other people, a sum below zero and a locked one', async () => {
    const actor = await createMember(db, admin, 'kabir');
    const [cash] = await cashOf(actor);
    const bank = await openAccount(db, actor, await privateSpace(db, actor), 'Bank');
    await expect(setCash(db, actor, bank, 5)).rejects.toThrow(/Only cash/);
    await expect(setCash(db, actor, cash!.id, -5)).rejects.toThrow(/zero or more/);
    await expect(setCash(db, admin, cash!.id, 5)).rejects.toMatchObject({ kind: 'missing' });
    await expect(setCash(db, { ...actor, via: 'ai' }, cash!.id, 5)).rejects.toMatchObject({ kind: 'forbidden' });
    await lockAccount(db, actor, cash!.id, { date: '2026-12-01', balance: 0 });
    await expect(setCash(db, actor, cash!.id, 5)).rejects.toThrow(/Unlock it first/);
  });
});

describe('the update for people who are here already', () => {
  it('adds the wallet once, and tells what splitting made from what people made', async () => {
    const steps = readFileSync(new URL('../drizzle/0031_cash_and_splitting.sql', import.meta.url), 'utf8')
      .split('--> statement-breakpoint')
      .slice(1);
    const update = async () => {
      for (const step of steps) await db.execute(sql.raw(step));
    };
    const old = await createMember(db, admin, 'old');
    const spaceId = await privateSpace(db, old);
    const account = (name: string, kind: 'cash' | 'other') =>
      createAccount(db, old, { spaceId, name, kind, holder: null, openingBalance: 0, date: TODAY });
    await db.execute(sql`delete from ledger_account where space_id = ${spaceId} and kind = 'cash'`);
    await account('Splitting: my own box', 'other');
    // From a group that is gone, as older versions left it.
    await db.execute(
      sql`insert into ledger_account (id, space_id, name, kind) values (gen_random_uuid(), ${spaceId}, 'Splitting: Goa', 'other')`
    );
    await update();
    await update();
    expect((await listAccounts(db, old, 'all')).map(item => item.name)).toEqual(['Splitting: my own box', 'Cash']);

    const wallet = await createMember(db, admin, 'wallet');
    const own = await privateSpace(db, wallet);
    await db.execute(sql`update ledger_account set name = 'My purse' where space_id = ${own} and kind = 'cash'`);
    await update();
    expect((await cashOf(wallet)).map(item => item.name)).toEqual(['My purse']);
  });
});
