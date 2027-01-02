import type { Friend, Paise } from '@richebutler/contract';
import { ChevronRight, Plus, Split, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAddGroup, useCurrentUser, useFriends, useGroups } from '@/data/api';
import { useAdd } from '@/layout/add';
import { NotFoundPage } from '@/pages/not-found';
import { friendSlug } from '@/pages/split-friend';
import { FriendChips, GroupTile, type Pick } from '@/pages/split-with';
import { Amount, RollingAmount } from '@/ui/amount';
import { slugOf } from '@/lib/slug';
import { Avatar } from '@/ui/avatar';
import { BalanceBars } from '@/ui/balance-bars';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Columns } from '@/ui/page';
import { Section } from '@/ui/section';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { rich, t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

const TABS: { value: 'groups' | 'friends'; label: string }[] = [
  { value: 'groups', label: t('Groups') },
  { value: 'friends', label: t('Friends') },
];

export function SplittingPage() {
  const { features } = useCurrentUser();
  const groups = useGroups();
  const friends = useFriends();
  const add = useAdd();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  if (!features.splitting) return <NotFoundPage />;
  const tab = params.get('show') === 'friends' ? 'friends' : 'groups';
  const sum = (pick: (balance: Paise) => number) =>
    friends.data?.reduce((total, item) => total + pick(item.balance), 0) ?? 0;
  const owed = sum(balance => Math.max(0, balance));
  const owe = sum(balance => Math.min(0, balance));
  const net = owed + owe;
  const open = friends.data?.filter(item => item.balance !== 0) ?? [];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Splitting')}</h1>
      <Columns>
        <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
          {friends.data ? (
            <div className="flex h-full flex-col justify-between gap-5">
              <div>
                <p className="text-muted">
                  {net === 0 ? t('Overall') : net > 0 ? t('Overall, you are owed') : t('Overall, you owe')}
                </p>
                {net === 0 ? (
                  <p className="mt-1 text-[32px] leading-10 font-semibold">
                    {open.length > 0 ? t('Even') : t('All settled')}
                  </p>
                ) : (
                  <RollingAmount
                    value={Math.abs(net)}
                    className={`mt-2 block text-hero font-semibold ${net > 0 ? 'text-gain' : 'text-loss'}`}
                  />
                )}
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-control bg-hover px-3 py-2">
                  <dt className="text-small text-muted">{t('Owed to you')}</dt>
                  <dd className="text-section font-semibold text-gain">
                    <Amount value={owed} />
                  </dd>
                </div>
                <div className="rounded-control bg-hover px-3 py-2">
                  <dt className="text-small text-muted">{t('You owe')}</dt>
                  <dd className="text-section font-semibold text-loss">
                    <Amount value={owe} />
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button look="main" onClick={() => add({ split: {} })}>
                  <Plus size={16} />
                  {t('Split an expense')}
                </Button>
                <Button onClick={() => setAdding(true)}>
                  <Users size={16} />
                  {t('New group')}
                </Button>
              </div>
            </div>
          ) : (
            !friends.error && <Skeleton plain count={3} />
          )}
        </section>
        {open.length > 0 && (
          <Section title={t('Who owes what')}>
            <div className="p-4">
              <BalanceBars
                title={t('What is open between you and each friend')}
                pays={t('You owe')}
                gets={t('Owes you')}
                items={open.map(item => ({ key: item.key, name: item.name, value: item.balance }))}
              />
            </div>
          </Section>
        )}
      </Columns>
      <PillTabs
        label={t('Show')}
        value={tab}
        options={TABS}
        onChange={next => setParams(next === 'friends' ? { show: next } : {}, { replace: true })}
      />
      <Problem error={groups.error ?? friends.error} />
      {tab === 'groups' && groups.data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Split} title={t('Nothing to split yet')}>
            {t(
              'Split a dinner with a friend right away, or make a group for a trip or your flat. Friends do not need a login, and never see your accounts.'
            )}
          </Message>
        </div>
      )}
      {tab === 'groups' && groups.data && groups.data.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {groups.data.map(item => (
            <li key={item.id}>
              <Link
                to={`/splitting/${slugOf(item, groups.data)}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hover focus-visible:-outline-offset-2"
              >
                <GroupTile name={item.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.name}</span>
                  <span className="block text-small text-muted">
                    {item.kind === 'family' ? t('Family, ') : ''}
                    {item.people} {item.people === 1 ? t('person') : t('people')}
                  </span>
                  {friends.data
                    ?.flatMap(friend => {
                      const balance = friend.groups.find(group => group.id === item.id)?.balance ?? 0;
                      return balance === 0 ? [] : [{ key: friend.key, name: friend.name, balance }];
                    })
                    .map(({ key, name, balance }) => (
                      <span key={key} className="block text-small text-muted">
                        {rich(balance > 0 ? '{from} owes you {amount}' : 'You owe {to} {amount}', {
                          from: name,
                          to: name,
                          amount: <Amount value={balance} className={balance > 0 ? 'text-gain' : 'text-loss'} />,
                        })}
                      </span>
                    ))}
                </span>
                <Standing balance={item.balance} />
                <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {tab === 'friends' && friends.data && <FriendList items={friends.data} />}
      <Dialog title={t('New group')} open={adding} onOpenChange={setAdding}>
        <GroupForm />
      </Dialog>
    </div>
  );
}

function FriendList({ items }: { items: Friend[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-card border border-line bg-surface">
        <Message icon={Users} title={t('No friends yet')}>
          {t('Everyone you split with shows up here, with what is open between the two of you.')}
        </Message>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {items.map(item => {
        const open = item.groups.filter(group => group.balance !== 0);
        return (
          <li key={item.key}>
            <Link
              to={`/splitting/friends/${encodeURIComponent(friendSlug(item, items))}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hover focus-visible:-outline-offset-2"
            >
              <Avatar name={item.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{item.name}</span>
                <span className="block text-small text-muted">{item.groups.map(group => group.name).join(', ')}</span>
                {open.length > 1 &&
                  open.map(group => (
                    <span key={group.id} className="block text-small text-muted">
                      {rich('{word} {amount} in {link}', {
                        word: group.balance > 0 ? t('Owes you') : t('You owe'),
                        amount: <Amount value={group.balance} />,
                        link: group.name,
                      })}
                    </span>
                  ))}
              </span>
              <FriendStanding balance={item.balance} isEven={open.length > 0} />
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** As `Standing`, seen from a friend. */
export function FriendStanding({ balance, isEven }: { balance: Paise; isEven: boolean }) {
  if (balance === 0) return <span className="shrink-0 text-muted">{isEven ? t('Even') : t('Settled')}</span>;
  return (
    <span className={`shrink-0 text-right ${balance > 0 ? 'text-gain' : 'text-loss'}`}>
      <span className="block text-small">{balance > 0 ? t('Owes you') : t('You owe')}</span>
      <Amount value={balance} className="block font-semibold" />
    </span>
  );
}

/** Where you stand, in words, so the colour is never the only sign. */
export function Standing({ balance }: { balance: Paise }) {
  if (balance === 0) return <span className="shrink-0 text-muted">{t('Settled')}</span>;
  return (
    <span className={`shrink-0 text-right ${balance < 0 ? 'text-loss' : 'text-gain'}`}>
      <span className="block text-small">{balance < 0 ? t('You owe') : t('You are owed')}</span>
      <Amount value={balance} className="block font-semibold" />
    </span>
  );
}

function GroupForm() {
  const add = useAddGroup();
  const navigate = useNavigate();
  const [friends, setFriends] = useState<Pick[]>([]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    add.mutate(
      {
        name: String(new FormData(event.currentTarget).get('name')),
        people: friends.filter(item => !item.userId).map(item => item.name),
        contactIds: friends.flatMap(item => item.userId ?? []),
      },
      { onSuccess: ({ id }) => void navigate(`/splitting/${id}`) }
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label={t('What is it for?')}
        name="name"
        required
        maxLength={80}
        autoFocus
        autoComplete="off"
        placeholder={t('Goa trip')}
      />
      <fieldset>
        <legend className="mb-1.5 font-semibold">{t('Who is in it?')}</legend>
        <FriendChips chosen={friends} onChange={setFriends} />
        <p className="mt-2 text-small text-muted">
          {t('You are in it already. People with a login get an invitation. For everyone else a name is enough.')}
        </p>
      </fieldset>
      <Problem error={add.error} />
      <Button type="submit" look="main" disabled={add.isPending}>
        {t('Create group')}
      </Button>
    </form>
  );
}
