import type { Account, NetWorth, NetWorthGroup, SpaceFilter } from '@financetracker/contract';
import type { Actor } from '@/core/actor';
import { listAccounts } from '@/core/ledger';
import type { Queryable } from '@/db/client';

const ASSET_GROUPS: Record<string, NetWorthGroup['key']> = {
  fund: 'funds',
  stock: 'stocks',
  foreign: 'stocks',
  fd: 'fixed',
  rd: 'fixed',
  bonds: 'fixed',
  ppf: 'retirement',
  epf: 'retirement',
  nps: 'retirement',
  property: 'property',
  gold: 'gold',
  vehicle: 'vehicles',
  split: 'lent',
  lent: 'lent',
};

/** Below zero is money owed, whatever kind of account it is. */
function groupOf({ kind, holds, balance }: Account): NetWorthGroup['key'] {
  if (balance < 0) {
    if (kind === 'card') return 'cards';
    if (kind === 'loan') return 'loans';
    return holds === 'split' ? 'friends' : 'overdrawn';
  }
  if (holds) return ASSET_GROUPS[holds] ?? 'other';
  if (kind === 'investment') return 'other';
  return kind === 'other' ? 'other' : 'cash';
}

const OWED: NetWorthGroup['key'][] = ['loans', 'cards', 'friends', 'overdrawn'];

/** Everything owned and everything owed, by class. Accounts with nothing in them are left out. */
export async function getNetWorth(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<NetWorth> {
  const accounts = (await listAccounts(db, actor, filter)).filter(account => account.balance !== 0);
  const groups = new Map<NetWorthGroup['key'], NetWorthGroup>();
  for (const account of accounts) {
    const key = groupOf(account);
    const group = groups.get(key) ?? { key, total: 0, items: [] };
    const { id, name, holder, spaceName, kind, holds, balance } = account;
    group.total += Math.abs(balance);
    group.items.push({ accountId: id, name, holder, spaceName, kind, holds, value: Math.abs(balance) });
    groups.set(key, group);
  }
  const sorted = [...groups.values()].sort((a, b) => b.total - a.total);
  for (const group of sorted) group.items.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  const owned = sorted.filter(group => !OWED.includes(group.key));
  const owed = sorted.filter(group => OWED.includes(group.key));
  const sum = (list: NetWorthGroup[]) => list.reduce((total, group) => total + group.total, 0);
  return { owned, owed, totalOwned: sum(owned), totalOwed: sum(owed), net: sum(owned) - sum(owed) };
}
