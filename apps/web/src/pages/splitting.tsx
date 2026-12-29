import type { Friend, Paise } from '@richebutler/contract';
import { Plus, Split, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAddGroup, useCurrentUser, useFriends, useGroups } from '@/data/api';
import { useAdd } from '@/layout/add';
import { NotFoundPage } from '@/pages/not-found';
import { FriendChips, GroupTile, type Pick } from '@/pages/split-with';
import { Amount, RollingAmount } from '@/ui/amount';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { rich, t } from '@/lib/i18n';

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
  const total = groups.data?.reduce((sum, item) => sum + item.balance, 0);
  const owed = groups.data?.reduce((sum, item) => sum + Math.max(0, item.balance), 0) ?? 0;
  const owe = groups.data?.reduce((sum, item) => sum + Math.min(0, item.balance), 0) ?? 0;

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">{t('Splitting')}</h1>
      <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
        {total === undefined ? (
          <div aria-busy={!groups.error} aria-label={t('Loading')} className="skeleton h-20" />
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">
                {total === 0 ? t('Overall') : total > 0 ? t('Overall, you are owed') : t('Overall, you owe')}
              </p>
              {total === 0 ? (
                <p className="mt-1 text-[32px] leading-10 font-semibold">{t('All settled')}</p>
              ) : (
                <RollingAmount
                  value={Math.abs(total)}
                  className={`mt-2 block text-hero font-semibold ${total > 0 ? 'text-gain' : 'text-loss'}`}
                />
              )}
              {owed > 0 && owe < 0 && (
                <p className="mt-2 text-small text-muted">
                  {rich('{amount} to get, {amount2} to pay', {
                    amount: <Amount value={owed} />,
                    amount2: <Amount value={owe} />,
                  })}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setAdding(true)}>
                <Users size={16} />
                {t('New group')}
              </Button>
              <Button look="main" onClick={() => add({ split: {} })}>
                <Plus size={16} />
                {t('Split an expense')}
              </Button>
            </div>
          </div>
        )}
      </section>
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
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {groups.data.map(item => (
            <li key={item.id}>
              <Link
                to={`/splitting/${item.id}`}
                className="flex h-full items-center gap-3 rounded-card border border-line bg-surface p-4 transition-colors hover:bg-hover"
              >
                <GroupTile name={item.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-section font-semibold">{item.name}</span>
                  <span className="block text-small text-muted">
                    {item.kind === 'family' ? t('Family, ') : ''}
                    {item.people} {item.people === 1 ? t('person') : t('people')}
                  </span>
                </span>
                <Standing balance={item.balance} />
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
    <ul className="divide-y divide-line rounded-card border border-line bg-surface">
      {items.map(item => {
        const open = item.groups.filter(group => group.balance !== 0);
        return (
          <li key={item.key} className="flex items-start gap-3 px-4 py-3">
            <Avatar name={item.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{item.name}</p>
              {open.map(group => (
                <p key={group.id} className="text-small text-muted">
                  {rich('{word} {amount} in {link}', {
                    word: group.balance > 0 ? t('Owes you') : t('You owe'),
                    amount: <Amount value={group.balance} />,
                    link: (
                      <Link to={`/splitting/${group.id}`} className="font-medium text-ink underline underline-offset-2">
                        {group.name}
                      </Link>
                    ),
                  })}
                </p>
              ))}
            </div>
            {item.balance === 0 ? (
              <span className="text-muted">{open.length > 0 ? t('Even') : t('Settled')}</span>
            ) : (
              <span className={`text-right ${item.balance > 0 ? 'text-gain' : 'text-loss'}`}>
                <span className="block text-small">{item.balance > 0 ? t('Owes you') : t('You owe')}</span>
                <Amount value={item.balance} className="block font-semibold" />
              </span>
            )}
          </li>
        );
      })}
    </ul>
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
