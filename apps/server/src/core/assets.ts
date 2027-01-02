import type { Asset, AssetInput, AssetKind, AssetValue, Day, Paise, SpaceFilter } from '@richebutler/contract';
import { and, desc, eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { isLoan, monthsLeft } from '@/core/asset-kinds';
import { assetFlows, valuedAssets } from '@/core/asset-values';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { createAccount, listAccounts, setDeleted, writableAccount, writeEntry } from '@/core/ledger';
import { yearlyReturn } from '@/core/returns';
import { requireRole } from '@/core/spaces';
import { refuseFuture } from '@/core/day';
import type { Database, Queryable, Transaction } from '@/db/client';
import { asset, assetValue, holding, ledgerAccount } from '@/db/schema';
import { pictureOf } from '@/core/picture';

export interface AssetDetails {
  kind: AssetKind;
  maturesOn: Day | null;
  maturityValue: Paise | null;
  provider: string | null;
  rate: number | null;
  monthly: Paise | null;
}

export interface NewValue {
  date: Day;
  value: Paise;
  /** Everything put in until this day. Empty when not known. */
  invested: Paise | null;
}

/** Everything of its own kind: deposits, provident funds, pension and gold. */
export async function listAssets(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Asset[]> {
  const accounts = await listAccounts(db, actor, filter);
  const idsOf = (...kinds: string[]) => accounts.filter(item => kinds.includes(item.kind)).map(item => item.id);
  const rows = await valuedAssets(db, idsOf('investment', 'loan'));
  const flowsOf = await assetFlows(db, idsOf('investment'));
  return rows
    .map((row): Asset => {
      const account = accounts.find(item => item.id === row.accountId)!;
      const flows = flowsOf.get(row.accountId);
      return {
        accountId: row.accountId,
        spaceId: account.spaceId,
        spaceName: account.spaceName,
        name: account.name,
        holder: account.holder,
        canEdit: account.canEdit,
        kind: row.kind,
        value: row.value,
        valueDate: row.valueDate,
        moved: row.moved,
        invested: row.invested,
        gain: row.invested === null ? null : row.value - row.invested,
        yearlyReturn: flows ? yearlyReturn(flows, 0, row.valueDate) : null,
        maturesOn: row.maturesOn,
        maturityValue: row.maturityValue,
        closedOn: row.closedOn,
        provider: row.provider,
        rate: row.rate,
        monthly: row.monthly,
        monthsLeft: isLoan(row.kind) ? monthsLeft(-row.value, row.rate, row.monthly) : null,
      };
    })
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/** Checks that someone may change this account, and holds back other changes to it until this one is done. */
async function lockInvestment(tx: Transaction, actor: Actor, accountId: string) {
  refuseAi(actor);
  await requireFeature(tx, 'investments');
  const account = await writableAccount(tx, actor, accountId);
  await tx.select({ id: ledgerAccount.id }).from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
  const [found] = await tx.select().from(asset).where(eq(asset.accountId, accountId));
  return { account, found };
}

async function lockAsset(tx: Transaction, actor: Actor, accountId: string) {
  const { account, found } = await lockInvestment(tx, actor, accountId);
  if (!found) throw new CoreError('missing', 'Investment not found.');
  return { ...found, spaceId: account.spaceId };
}

async function lockOpenAsset(tx: Transaction, actor: Actor, accountId: string) {
  const found = await lockAsset(tx, actor, accountId);
  if (found.closedOn) throw new CoreError('conflict', 'This is closed. Undo the closing first.');
  return found;
}

/** Adds one, in a new account or in an investment account that is there and holds nothing else. */
export async function createAsset(db: Database, actor: Actor, input: AssetInput): Promise<{ accountId: string }> {
  refuseAi(actor);
  refuseFuture(input.date);
  return db.transaction(async tx => {
    await requireFeature(tx, 'investments');
    const { target, kind, date, value, ...rest } = input;
    const { maturesOn, maturityValue, provider, rate, monthly } = rest;
    const owed = isLoan(kind);
    // What was put in says nothing about a loan.
    const invested = owed ? null : rest.invested;
    let accountId: string;
    if ('accountId' in target) {
      if (owed) throw new CoreError('invalid', 'A loan gets an account of its own.');
      accountId = target.accountId;
      const { account, found } = await lockInvestment(tx, actor, accountId);
      if (account.kind !== 'investment') throw new CoreError('invalid', 'Choose an investment account.');
      const holdings = await tx.$count(holding, eq(holding.accountId, accountId));
      if (found || holdings > 0) {
        throw new CoreError('conflict', 'This account already holds an investment. Use a new one.');
      }
    } else {
      accountId = await createAccount(tx, actor, {
        ...target,
        kind: owed ? 'loan' : 'investment',
        openingBalance: owed ? 0 - value : value,
        date,
      });
    }
    await tx.insert(asset).values({ accountId, kind, maturesOn, maturityValue, provider, rate, monthly });
    await tx.insert(assetValue).values({ accountId, date, value, invested });
    const { spaceId } = await writableAccount(tx, actor, accountId);
    await audit(tx, actor, { action: 'asset.add', spaceId, subjectId: accountId, detail: { kind } });
    return { accountId };
  });
}

export async function updateAsset(db: Database, actor: Actor, accountId: string, input: AssetDetails): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId, kind: before } = await lockAsset(tx, actor, accountId);
    const { kind, maturesOn, maturityValue, provider, rate, monthly } = input;
    if (isLoan(kind) !== isLoan(before)) {
      throw new CoreError('invalid', 'Something you own cannot become a loan. Add it separately.');
    }
    const old = await pictureOf(tx, 'asset', spaceId, accountId);
    await tx
      .update(asset)
      .set({ kind, maturesOn, maturityValue, provider, rate, monthly })
      .where(eq(asset.accountId, accountId));
    await audit(tx, actor, { action: 'asset.change', spaceId, subjectId: accountId, before: old });
  });
}

/** Takes away the details and values. The account stays, and shows its plain balance again. */
export async function removeAsset(db: Database, actor: Actor, accountId: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockOpenAsset(tx, actor, accountId);
    await tx.delete(asset).where(eq(asset.accountId, accountId));
    await audit(tx, actor, { action: 'asset.remove', spaceId, subjectId: accountId });
  });
}

/** Saves what it was worth on a day. A second value for the same day replaces the first. */
export async function setAssetValue(db: Database, actor: Actor, accountId: string, input: NewValue): Promise<void> {
  refuseFuture(input.date);
  await db.transaction(async tx => {
    const { spaceId, kind } = await lockOpenAsset(tx, actor, accountId);
    const { date, value } = input;
    const invested = isLoan(kind) ? null : input.invested;
    const before = await pictureOf(tx, 'asset', spaceId, accountId);
    await tx
      .insert(assetValue)
      .values({ accountId, date, value, invested })
      .onConflictDoUpdate({ target: [assetValue.accountId, assetValue.date], set: { value, invested } });
    await audit(tx, actor, { action: 'asset.value', spaceId, subjectId: accountId, before });
  });
}

export async function removeAssetValue(db: Database, actor: Actor, accountId: string, date: Day): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockOpenAsset(tx, actor, accountId);
    const before = await pictureOf(tx, 'asset', spaceId, accountId);
    const [removed] = await tx
      .delete(assetValue)
      .where(and(eq(assetValue.accountId, accountId), eq(assetValue.date, date)))
      .returning({ date: assetValue.date });
    if (!removed) throw new CoreError('missing', 'There is no value for this day.');
    if ((await tx.$count(assetValue, eq(assetValue.accountId, accountId))) === 0) {
      throw new CoreError('conflict', 'This is the only value. Change it instead.');
    }
    await audit(tx, actor, { action: 'asset.value_remove', spaceId, subjectId: accountId, before });
  });
}

export async function listAssetValues(db: Queryable, actor: Actor, accountId: string): Promise<AssetValue[]> {
  const missing = () => new CoreError('missing', 'Investment not found.');
  const [account] = await db
    .select({ spaceId: ledgerAccount.spaceId })
    .from(asset)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, asset.accountId))
    .where(eq(asset.accountId, accountId));
  if (!account) throw missing();
  await requireRole(db, actor, account.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  return db
    .select({ date: assetValue.date, value: assetValue.value, invested: assetValue.invested })
    .from(assetValue)
    .where(eq(assetValue.accountId, accountId))
    .orderBy(desc(assetValue.date));
}

/**
 * Marks it as paid out or sold, and moves the money that came back to an account when one is chosen. For a loan it is the
 * other way round: the last payment goes from that account into the loan.
 */
export async function closeAsset(
  db: Database,
  actor: Actor,
  accountId: string,
  input: { date: Day; payout: { toAccountId: string; amount: Paise } | null }
): Promise<void> {
  refuseFuture(input.date);
  await db.transaction(async tx => {
    const { spaceId, kind } = await lockOpenAsset(tx, actor, accountId);
    const owed = isLoan(kind);
    const [last] = await tx
      .select({ date: assetValue.date })
      .from(assetValue)
      .where(eq(assetValue.accountId, accountId))
      .orderBy(desc(assetValue.date))
      .limit(1);
    if (input.date < last!.date) {
      throw new CoreError('invalid', `There is a value from ${last!.date}. Choose that day or a later one.`);
    }
    let closingId: string | null = null;
    if (input.payout) {
      const { toAccountId, amount } = input.payout;
      const [account] = await tx
        .select({ name: ledgerAccount.name })
        .from(ledgerAccount)
        .where(eq(ledgerAccount.id, accountId));
      closingId = await writeEntry(tx, actor, {
        type: 'transfer',
        accountId: owed ? toAccountId : accountId,
        toAccountId: owed ? accountId : toAccountId,
        amount,
        date: input.date,
        description: `${account!.name} ${owed ? 'paid off' : 'closed'}`,
      });
    }
    await tx.update(asset).set({ closedOn: input.date, closingId }).where(eq(asset.accountId, accountId));
    await audit(tx, actor, { action: 'asset.close', spaceId, subjectId: accountId });
  });
}

/** Undoes closing, together with the transfer it made. */
export async function reopenAsset(db: Database, actor: Actor, accountId: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId, closedOn, closingId } = await lockAsset(tx, actor, accountId);
    if (!closedOn) throw new CoreError('conflict', 'This is not closed.');
    if (closingId) await setDeleted(tx, actor, closingId, true);
    await tx.update(asset).set({ closedOn: null, closingId: null }).where(eq(asset.accountId, accountId));
    await audit(tx, actor, { action: 'asset.reopen', spaceId, subjectId: accountId });
  });
}
