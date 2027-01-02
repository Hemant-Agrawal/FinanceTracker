import type { AssetInput } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import * as assets from '@/core/assets';
import { importCas } from '@/core/cas-import';
import { setFeature } from '@/core/features';
import { getPortfolio } from '@/core/holdings';
import { addEntry, createAccount, listAccounts, listTransactions } from '@/core/ledger';
import { listNotifications } from '@/core/notifications';
import { createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { emailOutbox } from '@/db/schema';
import { sendReminders } from '@/reminders';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string, on = db, inviter = admin) {
  const actor = await createMember(on, inviter, name);
  const spaceId = await privateSpace(on, actor);
  const bank = await openAccount(on, actor, spaceId, 'HDFC', 5_00_000_00);
  const add = async (change: Partial<AssetInput> = {}, title = 'SBI deposit') =>
    (
      await assets.createAsset(on, actor, {
        target: { spaceId, name: title, holder: null },
        kind: 'fd',
        date: '2026-04-01',
        value: 1_00_000_00,
        invested: 1_00_000_00,
        maturesOn: null,
        maturityValue: null,
        provider: null,
        rate: null,
        monthly: null,
        ...change,
      })
    ).accountId;
  const get = async (id: string) => (await assets.listAssets(on, actor, 'all')).find(item => item.accountId === id)!;
  const move = (toAccountId: string, amount: number, date: string) =>
    addEntry(on, actor, { type: 'transfer', accountId: bank, toAccountId, amount, date, description: 'Deposit' });
  const account = async (id: string) => (await listAccounts(on, actor, 'all')).find(item => item.id === id)!;
  return { actor, spaceId, bank, add, get, move, account };
}

describe('investments by category', () => {
  it('adds up each kind, with a yearly return from the day something was bought', async () => {
    const { actor, add, get, move } = await person('categories');
    const coins = await add(
      { kind: 'gold', date: '2024-01-01', value: 1_00_000_00, invested: 1_00_000_00 },
      'Gold coins'
    );
    await assets.setAssetValue(db, actor, coins, { date: '2024-12-31', value: 1_10_000_00, invested: 1_00_000_00 });
    expect((await get(coins)).yearlyReturn).toBeCloseTo(10, 1);
    await add({ kind: 'property', date: '2026-04-01', value: 90_00_000_00, invested: 40_00_000_00 }, 'Flat');
    await add({ kind: 'property', value: 10_00_000_00, invested: null }, 'Plot');
    const closed = await add({ kind: 'gold', value: 50_000_00, invested: 50_000_00 }, 'Old coins');
    await assets.closeAsset(db, actor, closed, { date: '2026-05-01', payout: null });

    const { categories } = await getPortfolio(db, actor, 'all');
    expect(categories).toEqual([
      // Nobody said when the flat was paid, nor what the plot cost.
      { kind: 'property', count: 2, value: 1_00_00_000_00, invested: null, gain: null, yearlyReturn: null },
      {
        kind: 'gold',
        count: 1,
        value: 1_10_000_00,
        invested: 1_00_000_00,
        gain: 10_000_00,
        yearlyReturn: expect.closeTo(10, 1),
      },
    ]);

    // A payment counts from its own day, one that nobody recorded from the day of the next value.
    const ppf = await add({ kind: 'ppf', date: '2024-01-01' }, 'PPF');
    await move(ppf, 1_00_000_00, '2024-12-31');
    await assets.setAssetValue(db, actor, ppf, { date: '2025-12-31', value: 2_31_000_00, invested: 2_00_000_00 });
    expect((await get(ppf)).yearlyReturn).toBeCloseTo(10, 1);
    await assets.setAssetValue(db, actor, ppf, { date: '2026-01-31', value: 3_31_000_00, invested: 3_00_000_00 });
    expect((await get(ppf)).yearlyReturn).toBeGreaterThan(8);
    await assets.setAssetValue(db, actor, ppf, { date: '2026-02-28', value: 3_31_000_00, invested: null });
    expect((await get(ppf)).yearlyReturn).toBeNull();
  });
});

describe('investments entered by hand', () => {
  it('count the last typed value, plus money moved in after it', async () => {
    const { actor, add, get, move, account } = await person('asha');
    const id = await add({ kind: 'ppf' }, 'PPF');
    await move(id, 5_000_00, '2026-04-01');
    // The same day is taken to be part of the typed value.
    expect(await get(id)).toMatchObject({ kind: 'ppf', value: 1_00_000_00, gain: 0, moved: 0 });
    await move(id, 10_000_00, '2026-05-05');
    expect(await get(id)).toMatchObject({ value: 1_10_000_00, invested: 1_10_000_00, moved: 10_000_00, gain: 0 });
    await assets.setAssetValue(db, actor, id, { date: '2026-06-30', value: 1_13_000_00, invested: 1_10_000_00 });
    expect(await get(id)).toMatchObject({ value: 1_13_000_00, gain: 3_000_00, moved: 0, valueDate: '2026-06-30' });
    expect(await account(id)).toMatchObject({ balance: 1_13_000_00, holds: 'ppf' });
    const portfolio = await getPortfolio(db, actor, 'all');
    expect(portfolio).toMatchObject({ value: 1_13_000_00, gain: 3_000_00, yearlyReturn: null, holdings: [] });
    const { netWorth } = await getToday(db, actor, 'all', '2026-12-26');
    expect(netWorth).toBe(5_00_000_00 - 15_000_00 + 1_13_000_00);
  });

  it('replace a value on the same day, and keep at least one', async () => {
    const { actor, add, get } = await person('bala');
    const id = await add({ invested: null });
    expect(await get(id)).toMatchObject({ invested: null, gain: null });
    await assets.setAssetValue(db, actor, id, { date: '2026-04-01', value: 99_000_00, invested: null });
    expect(await assets.listAssetValues(db, actor, id)).toEqual([
      { date: '2026-04-01', value: 99_000_00, invested: null },
    ]);
    await expect(assets.removeAssetValue(db, actor, id, '2026-04-01')).rejects.toThrow(/only value/);
    expect(await assets.listAssetValues(db, actor, id)).toHaveLength(1);
    await assets.setAssetValue(db, actor, id, { date: '2026-05-01', value: 1, invested: null });
    await assets.removeAssetValue(db, actor, id, '2026-05-01');
    expect((await get(id)).value).toBe(99_000_00);
    const future = { date: '2099-01-01', value: 1, invested: null };
    await expect(assets.setAssetValue(db, actor, id, future)).rejects.toThrow(/future/);
  });

  it('can be closed into the bank, and opened again', async () => {
    const { actor, bank, add, get, account } = await person('chitra');
    const id = await add();
    const close = (date: string, amount = 1_07_000_00) =>
      assets.closeAsset(db, actor, id, { date, payout: { toAccountId: bank, amount } });
    await expect(close('2026-03-31')).rejects.toThrow(/value from 2026-04-01/);
    await close('2026-10-01');
    expect(await get(id)).toMatchObject({ value: 0, closedOn: '2026-10-01' });
    expect((await account(id)).balance).toBe(0);
    expect((await account(bank)).balance).toBe(6_07_000_00);
    await expect(close('2026-10-02')).rejects.toThrow(/closed/);
    await expect(assets.removeAsset(db, actor, id)).rejects.toThrow(/closed/);
    await assets.reopenAsset(db, actor, id);
    expect(await get(id)).toMatchObject({ value: 1_00_000_00, closedOn: null });
    expect((await account(bank)).balance).toBe(5_00_000_00);
    await expect(assets.reopenAsset(db, actor, id)).rejects.toThrow(/not closed/);
    await assets.closeAsset(db, actor, id, { date: '2026-10-01', payout: null });
    expect((await account(bank)).balance).toBe(5_00_000_00);
  });

  it('can use an account that is there, unless it holds something else', async () => {
    const { actor, spaceId, bank, add, account } = await person('deepa');
    const open = (name: string) =>
      createAccount(db, actor, {
        spaceId,
        name,
        kind: 'investment',
        holder: null,
        openingBalance: 80_000_00,
        date: '2026-04-01',
      });
    const old = await open('Old PPF');
    await add({ target: { accountId: old }, kind: 'ppf' });
    expect(await account(old)).toMatchObject({ balance: 1_00_000_00, holds: 'ppf' });
    await expect(add({ target: { accountId: old } })).rejects.toThrow(/already holds/);
    await expect(add({ target: { accountId: bank } })).rejects.toThrow(/investment account/);
    await expect(add({}, 'Old PPF')).rejects.toThrow(/already has an account/);

    const rows = [
      '01-Apr-2026 To 30-Apr-2026',
      'Folio No: 5550001',
      'EX01-Example Fund - ISIN: INF000X01AA1',
      'Opening Unit Balance: 0.000',
      '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000',
      'Closing Unit Balance: 100.000 NAV on 30-Apr-2026: INR 11.0000',
    ];
    const cas = (accountId: string) => importCas(db, actor, 'secret', { accountId, rows, indexes: [0] });
    await expect(cas(old)).rejects.toThrow(/Choose another one/);
    const funds = await open('Funds');
    await cas(funds);
    await expect(add({ target: { accountId: funds } })).rejects.toThrow(/already holds/);
    expect((await account(funds)).holds).toBe('fund');

    // Without its details, the account is a plain one again.
    await assets.removeAsset(db, actor, old);
    expect(await account(old)).toMatchObject({ balance: 80_000_00, holds: null });
  });

  it('are private to their space, closed to assistants, and only changed by editors', async () => {
    const { actor, add } = await person('esha');
    const id = await add();
    const value = { date: '2026-05-01', value: 1, invested: null };
    const stranger = await createMember(db, admin, 'stranger');
    const details = {
      kind: 'gold',
      maturesOn: null,
      maturityValue: null,
      provider: null,
      rate: null,
      monthly: null,
    } as const;
    const changes = (who: Actor, accountId: string) => [
      () => assets.updateAsset(db, who, accountId, details),
      () => assets.removeAsset(db, who, accountId),
      () => assets.setAssetValue(db, who, accountId, value),
      () => assets.removeAssetValue(db, who, accountId, '2026-04-01'),
      () => assets.closeAsset(db, who, accountId, { date: '2026-05-01', payout: null }),
      () => assets.reopenAsset(db, who, accountId),
    ];
    for (const other of [stranger, admin]) {
      expect(await assets.listAssets(db, other, 'all')).toEqual([]);
      await expect(assets.listAssetValues(db, other, id)).rejects.toMatchObject({ kind: 'missing' });
      for (const change of changes(other, id)) await expect(change()).rejects.toMatchObject({ kind: 'missing' });
    }
    for (const change of changes({ ...actor, via: 'ai' }, id)) {
      await expect(change()).rejects.toMatchObject({ kind: 'forbidden' });
    }

    const family = await createFamilySpace(db, actor, 'Family');
    const shared = await add({ target: { spaceId: family.id, name: 'Gold', holder: null }, kind: 'gold' });
    const invite = await access.createInvite(db, actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, stranger, tokenOf(invite.url));
    expect(await assets.listAssets(db, stranger, 'all')).toMatchObject([{ name: 'Gold', canEdit: false }]);
    for (const change of changes(stranger, shared)) await expect(change()).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('saves nothing at all when closing fails half way', async () => {
    const { actor, add, get } = await person('farah');
    const id = await add();
    const family = await createFamilySpace(db, actor, 'Other');
    const elsewhere = await openAccount(db, actor, family.id, 'Joint');
    const payout = { toAccountId: elsewhere, amount: 1_00 };
    await expect(assets.closeAsset(db, actor, id, { date: '2026-05-01', payout })).rejects.toThrow(/same space/);
    expect((await get(id)).closedOn).toBeNull();
    const list = {
      space: 'all',
      search: 'closed',
      type: 'all',
      sort: 'date',
      direction: 'asc',
      page: 1,
      pageSize: 5,
    } as const;
    expect((await listTransactions(db, actor, list)).total).toBe(0);
  });
});

describe('maturity reminders', () => {
  it('come a week before, on the day, and weekly until closed', async () => {
    const { db: own } = await createDatabase();
    const owner = await createAdmin(own);
    const { actor, add } = await person('gita', own, owner);
    const id = await add({ maturesOn: '2026-12-20' });
    const titles = async () =>
      (await listNotifications(own, actor, { unreadOnly: false, page: 1, pageSize: 50 })).rows
        .map(item => item.title)
        .filter(title => title.startsWith('SBI'));
    const run = (day: string) =>
      sendReminders(own, { appUrl: APP_URL, emailReady: true, now: new Date(`${day}T10:00:00Z`) });
    await run('2026-12-12');
    expect(await titles()).toEqual([]);
    // Works without the bills feature.
    await setFeature(own, owner, 'bills', false);
    await run('2026-12-13');
    await run('2026-12-14');
    expect(await titles()).toEqual(['SBI deposit matures in 7 days']);
    await run('2026-12-20');
    await run('2026-12-21');
    await run('2026-12-22');
    expect(await titles()).toEqual([
      'SBI deposit matured on 2026-12-20',
      'SBI deposit matures today',
      'SBI deposit matures in 7 days',
    ]);
    expect(await own.$count(emailOutbox)).toBe(3);
    await assets.closeAsset(own, actor, id, { date: '2026-12-22', payout: null });
    await run('2026-12-30');
    expect(await titles()).toHaveLength(3);
  });
});
