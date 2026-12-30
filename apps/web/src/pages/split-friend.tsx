import type { Friend, FriendEntry } from '@richebutler/contract';
import { ArrowLeft, HandCoins, Plus, Receipt } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useBetween, useCurrentUser, useFriends, useGroup, useGroups } from '@/data/api';
import { useAdd } from '@/layout/add';
import { formatFullDay, formatMonth, formatShortMonth } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { slugOf } from '@/lib/slug';
import { useNamed } from '@/lib/use-named';
import { NotFoundPage } from '@/pages/not-found';
import { PaymentForm } from '@/pages/split-forms';
import { GroupTile } from '@/pages/split-with';
import { FriendStanding } from '@/pages/splitting';
import { Amount, RollingAmount } from '@/ui/amount';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';

const PER_PAGE = 25;

const asNamed = (friends: Friend[]) => friends.map(({ key, name }) => ({ id: key, name }));
/** How the address names a friend. */
export const friendSlug = (friend: Friend, friends: Friend[]) =>
  slugOf({ id: friend.key, name: friend.name }, asNamed(friends));

/** One friend over all groups: what is open, where, and what the two of you paid for each other. */
export function SplitFriendPage() {
  const { features } = useCurrentUser();
  const friends = useFriends();
  const key = useNamed(friends.data && asNamed(friends.data));
  const friend = friends.data?.find(item => item.key === key);
  if (!features.splitting || (friends.data && !friend)) return <NotFoundPage />;
  if (!friend) {
    if (friends.error) return <Problem error={friends.error} />;
    return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  }
  return <OneFriend key={friend.key} friend={friend} />;
}

function OneFriend({ friend }: { friend: Friend }) {
  const groups = useGroups();
  const add = useAdd();
  const [pages, setPages] = useState(1);
  const between = useBetween(friend.key, pages * PER_PAGE);
  const [settling, setSettling] = useState<string>();
  const months = Map.groupBy(between.data?.rows ?? [], item => item.date.slice(0, 7));
  const { balance, name } = friend;
  const isOpen = friend.groups.some(group => group.balance !== 0);
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <Link
        to="/splitting?show=friends"
        className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        {t('Friends')}
      </Link>
      <Split
        side={
          <>
            <section aria-label={name} className="rounded-card border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <Avatar name={name} />
                <h1 className="line-clamp-2 min-w-0 flex-1 text-title font-bold break-words">{name}</h1>
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-muted">
                    {balance === 0 ? t('Between the two of you') : balance > 0 ? t('Owes you') : t('You owe')}
                  </p>
                  {balance === 0 ? (
                    <p className="mt-1 text-[28px] leading-9 font-semibold">{isOpen ? t('Even') : t('All settled')}</p>
                  ) : (
                    <RollingAmount
                      value={Math.abs(balance)}
                      className={`mt-2 block text-hero font-semibold ${balance > 0 ? 'text-gain' : 'text-loss'}`}
                    />
                  )}
                </div>
                <Button
                  look="main"
                  onClick={() => add({ split: { friends: [{ key: friend.key, name, userId: friend.userId }] } })}
                >
                  <Plus size={16} />
                  {t('Split an expense')}
                </Button>
              </div>
            </section>
            <Section title={t('Groups with {name}', { name })}>
              {friend.groups.map(group => {
                const known = groups.data?.find(item => item.id === group.id);
                return (
                  <div key={group.id} className="flex items-center gap-3 px-4 py-2.5">
                    <GroupTile name={group.name} small />
                    <Link
                      to={`/splitting/${known ? slugOf(known, groups.data!) : group.id}`}
                      className="min-w-0 flex-1 truncate font-semibold hover:underline"
                    >
                      {group.name}
                    </Link>
                    <FriendStanding balance={group.balance} isEven={false} />
                    {group.balance !== 0 && known?.role !== 'viewer' && (
                      <Button
                        small
                        aria-label={t('Settle up in {name}', { name: group.name })}
                        onClick={() => setSettling(group.id)}
                      >
                        <HandCoins size={14} aria-hidden="true" />
                        {t('Settle up')}
                      </Button>
                    )}
                  </div>
                );
              })}
            </Section>
            {between.data && <Months rows={between.data.rows} name={name} />}
          </>
        }
      >
        <Problem error={between.error} />
        {between.data?.total === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={Receipt} title={t('Nothing between you yet')}>
              {t('What one of you pays for the other shows up here, from every group you share.')}
            </Message>
          </div>
        )}
        {[...months].map(([month, items]) => (
          <section key={month} aria-label={formatMonth(month)}>
            <h2 className="px-1 pb-1.5 text-small font-semibold text-muted">{formatMonth(month)}</h2>
            <ul className="divide-y divide-line rounded-card border border-line bg-surface">
              {items.map(item => (
                <Row key={item.id} item={item} name={name} />
              ))}
            </ul>
          </section>
        ))}
        {between.data && between.data.rows.length < between.data.total && (
          <Button className="self-start" disabled={between.isPlaceholderData} onClick={() => setPages(pages + 1)}>
            {t('Load more')}
          </Button>
        )}
        {friend.groups.length > 0 && between.data && between.data.total > 0 && (
          <p className="text-small text-muted">
            {t(
              'A group with several people is settled with as few payments as possible, so what is open can differ from the sum of these lines.'
            )}
          </p>
        )}
      </Split>
      <Dialog title={t('Settle up')} open={settling !== undefined} onOpenChange={() => setSettling(undefined)}>
        {settling && <Settle groupId={settling} friend={friend} onDone={() => setSettling(undefined)} />}
      </Dialog>
    </div>
  );
}

/** The payment that closes what is open between the two in one group. */
function Settle({ groupId, friend, onDone }: { groupId: string; friend: Friend; onDone: () => void }) {
  const { data, error } = useGroup(groupId);
  if (error) return <Problem error={error} />;
  if (!data) return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40" />;
  const them = data.people.find(person =>
    friend.userId ? person.userId === friend.userId : person.name.trim().toLowerCase() === friend.key
  );
  const start = data.debts.find(
    debt => [debt.from, debt.to].includes(data.me!) && [debt.from, debt.to].includes(them?.id ?? '')
  );
  return <PaymentForm group={data} start={start} onDone={onDone} />;
}

const SHOWN_MONTHS = 6;

/** How much went back and forth in the last months. Only for what is loaded, and only when there is something to compare. */
function Months({ rows, name }: { rows: FriendEntry[]; name: string }) {
  const sums = new Map<string, { mine: number; theirs: number }>();
  for (const item of rows) {
    if (item.kind === 'payment') continue;
    const month = item.date.slice(0, 7);
    const sum = sums.get(month) ?? { mine: 0, theirs: 0 };
    if (item.paidByMe) sum.mine += item.effect;
    else sum.theirs -= item.effect;
    sums.set(month, sum);
  }
  const months = [...sums].slice(0, SHOWN_MONTHS).reverse();
  if (months.length === 0) return null;
  const most = Math.max(...months.flatMap(([, sum]) => [sum.mine, sum.theirs]));
  const bar = (value: number, colour: string) => (
    <span className="flex items-center gap-2">
      <span className="h-2.5 min-w-0 flex-1">
        <span className={`block h-full rounded-r-full ${colour}`} style={{ width: `${(value / most) * 100}%` }} />
      </span>
      <Amount value={value} className="w-20 shrink-0 text-right text-small font-medium" />
    </span>
  );
  return (
    <Section title={t('Paid for each other')}>
      <div className="p-4">
        <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-gain" />
            {t('You paid for {name}', { name })}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-loss" />
            {t('{name} paid for you', { name })}
          </span>
        </p>
        <ul className="flex flex-col gap-3">
          {months.map(([month, sum]) => (
            <li key={month} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-2">
              <span className="text-small text-muted">
                <span aria-hidden="true">{formatShortMonth(month)}</span>
                <span className="sr-only">{formatMonth(month)}</span>
              </span>
              <span className="flex flex-col gap-1">
                {bar(sum.mine, 'bg-gain')}
                {bar(sum.theirs, 'bg-loss')}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

function Row({ item, name }: { item: FriendEntry; name: string }) {
  const { effect, kind, paidByMe } = item;
  const amount = <Amount value={item.amount} />;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      {kind === 'payment' ? (
        <span className="tint-1 inline-flex size-9 shrink-0 items-center justify-center rounded-control">
          <HandCoins size={18} aria-hidden="true" />
        </span>
      ) : (
        <CategoryIcon name={item.category} />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {kind === 'expense'
            ? item.description
            : paidByMe
              ? t('You paid {to}', { to: name })
              : t('{from} paid you', { from: name })}
        </span>
        <span className="block text-small text-muted">
          {formatFullDay(item.date)}, {item.group.name}
          {kind === 'expense' && (
            <>, {rich(paidByMe ? 'You paid {amount}' : '{name} paid {amount}', { name, amount })}</>
          )}
        </span>
      </span>
      <span className={`shrink-0 text-right ${effect > 0 ? 'text-gain' : 'text-loss'}`}>
        {kind === 'expense' && (
          <span className="block text-small">{effect > 0 ? t('you lent') : t('you borrowed')}</span>
        )}
        <Amount value={effect} className="block font-semibold" />
      </span>
    </li>
  );
}
