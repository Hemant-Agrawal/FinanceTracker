import type { Transaction } from '@financetracker/contract';
import { House, Split } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useShareWithFamily, useSplitNow, useTakeBack } from '@/data/api';
import { EQUAL, readShares, ShareEditor } from '@/pages/share-editor';
import { companyOf, NOBODY, SplitWith, useSharers } from '@/pages/split-with';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';

/** For an expense that is already there: split it, or make it one of the family. Both can be undone. */
export function ShareActions({ row, onDone }: { row: Transaction; onDone: () => void }) {
  const { spaces, features } = useCurrentUser();
  const share = useShareWithFamily();
  const takeBack = useTakeBack();
  const [splitting, setSplitting] = useState(false);
  const isOwn = spaces.some(item => item.id === row.spaceId && item.kind === 'private');
  const families = spaces.filter(item => item.kind === 'family' && item.role !== 'viewer');

  if (row.split) {
    return (
      <p className="mt-3 flex items-center gap-2 rounded-control bg-hover px-3 py-2">
        <Split size={16} aria-hidden="true" className="shrink-0 text-muted" />
        <span>
          Split in{' '}
          <Link
            to={`/splitting/${row.split.groupId}`}
            className="font-semibold text-accent underline underline-offset-4"
          >
            {row.split.name}
          </Link>
          . Change it there.
        </span>
      </p>
    );
  }
  if (row.family && isOwn) {
    return (
      <div className="mt-3 flex flex-col gap-2 rounded-control bg-hover px-3 py-2">
        <div className="flex items-center gap-3">
          <House size={16} aria-hidden="true" className="shrink-0 text-muted" />
          <p className="min-w-0 flex-1">You paid this for {row.family}. It counts as spending there.</p>
          {row.canEdit && (
            <Button small disabled={takeBack.isPending} onClick={() => takeBack.mutate(row.id, { onSuccess: onDone })}>
              Make it mine again
            </Button>
          )}
        </div>
        <Problem error={takeBack.error} />
      </div>
    );
  }
  if (!isOwn || !row.canEdit || row.type !== 'expense' || (!features.splitting && families.length === 0)) return null;
  if (splitting) return <SplitForm row={row} onDone={onDone} onCancel={() => setSplitting(false)} />;
  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {features.splitting && (
          <Button onClick={() => setSplitting(true)}>
            <Split size={16} />
            Split this
          </Button>
        )}
        {families.map(item => (
          <Button
            key={item.id}
            disabled={share.isPending}
            onClick={() => share.mutate({ id: row.id, familyId: item.id }, { onSuccess: onDone })}
          >
            <House size={16} />
            It was for {item.name}
          </Button>
        ))}
      </div>
      <Problem error={share.error} />
    </div>
  );
}

function SplitForm({ row, onDone, onCancel }: { row: Transaction; onDone: () => void; onCancel: () => void }) {
  const split = useSplitNow();
  const [chosen, setChosen] = useState(NOBODY);
  const [shares, setShares] = useState(EQUAL);
  const [problem, setProblem] = useState<string>();
  const people = useSharers(chosen);
  const amount = Math.abs(row.amount);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (people.length < 2) return setProblem('Choose who to split with.');
    const parts = readShares(shares, people, amount);
    if (typeof parts === 'string') return setProblem(parts);
    setProblem(undefined);
    split.mutate(
      {
        company: companyOf(chosen),
        date: row.date,
        description: row.description,
        amount,
        category: row.category,
        paidBy: 'me',
        split: parts,
        accountId: null,
        transactionId: row.id,
      },
      { onSuccess: onDone }
    );
  };
  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-4 rounded-card border border-line p-3">
      <p className="font-semibold">
        Split <Amount value={amount} /> with
      </p>
      <SplitWith
        value={chosen}
        onChange={next => {
          setChosen(next);
          setShares(EQUAL);
        }}
      />
      {people.length > 1 && <ShareEditor people={people} amount={amount} value={shares} onChange={setShares} />}
      <Problem error={problem ?? split.error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={split.isPending}>
          Split
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
