import type { Paise } from '@financetracker/contract';
import { Plus, Split } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAddGroup, useCurrentUser, useGroups } from '@/data/api';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

export function SplittingPage() {
  const { features } = useCurrentUser();
  const { data, error } = useGroups();
  const [adding, setAdding] = useState(false);
  if (!features.splitting) return <NotFoundPage />;

  return (
    <div className="max-w-6xl pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Splitting</h1>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plus size={16} />
          New group
        </Button>
      </div>
      <p className="flex min-h-7 items-center text-muted">Shared expenses, and who owes whom.</p>
      <div className="mt-2 flex flex-col gap-3">
        <Problem error={error} />
        {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
        {data?.length === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={Split} title="No groups yet">
              Make one for a trip, a flat or a dinner. Friends do not need a login, and never see your accounts.
            </Message>
          </div>
        )}
        {data && data.length > 0 && (
          <Section title="Your groups">
            {data.map(item => (
              <Link
                key={item.id}
                to={`/splitting/${item.id}`}
                className="flex items-center gap-4 px-4 py-2 hover:bg-hover"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.name}</span>
                  <span className="block text-small text-muted">
                    {item.kind === 'family' ? 'Family space, ' : ''}
                    {item.people} {item.people === 1 ? 'person' : 'people'}
                  </span>
                </span>
                <Standing balance={item.balance} />
              </Link>
            ))}
          </Section>
        )}
      </div>
      <Dialog title="New group" open={adding} onOpenChange={setAdding}>
        <GroupForm />
      </Dialog>
    </div>
  );
}

/** Where you stand, in words, so the colour is never the only sign. */
export function Standing({ balance }: { balance: Paise }) {
  if (balance === 0) return <span className="shrink-0 text-muted">Settled</span>;
  return (
    <span className={`shrink-0 text-right ${balance < 0 ? 'text-loss' : 'text-gain'}`}>
      <span className="block text-small">{balance < 0 ? 'You owe' : 'You are owed'}</span>
      <Amount value={balance} className="block font-semibold" />
    </span>
  );
}

function GroupForm() {
  const add = useAddGroup();
  const navigate = useNavigate();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const people = String(form.get('people'))
      .split(/[,\n]/)
      .map(name => name.trim())
      .filter(Boolean);
    add.mutate(
      { name: String(form.get('name')), people },
      { onSuccess: ({ id }) => void navigate(`/splitting/${id}`) }
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Name" name="name" required maxLength={80} autoFocus autoComplete="off" placeholder="Goa trip" />
      <Field
        label="Friends (optional)"
        name="people"
        autoComplete="off"
        placeholder="Meera, Ravi"
        hint="Names with commas between them. You are in it already. They do not need a login."
      />
      <Problem error={add.error} />
      <Button type="submit" look="main" disabled={add.isPending}>
        Create group
      </Button>
    </form>
  );
}
