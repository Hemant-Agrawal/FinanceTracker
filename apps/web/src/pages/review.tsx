import type { Transaction, WaitingMessage } from '@financetracker/contract';
import { Check, CircleCheck, Settings2, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCategories,
  useConfirmAll,
  useConfirmReview,
  useIgnoreMessage,
  usePlaceMessage,
  useTransactions,
  useWaitingMessages,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatDay } from '@/lib/date';
import { accountOf } from '@/lib/wording';
import { Amount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const SHOWN = 50;
const BOX = 'h-(--control-h) rounded-control border border-field-line bg-surface px-2 max-md:text-base';

/** What came in by itself and was not sure. One look each, and a rule makes sure it is not asked again. */
export function ReviewPage() {
  const space = useChosenSpace();
  const messages = useWaitingMessages();
  const all = useConfirmAll();
  const { data, error } = useTransactions({
    space,
    search: '',
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: SHOWN,
    review: true,
  });
  const rows = data?.rows.filter(row => row.canEdit) ?? [];
  const isDone = data && messages.data && rows.length + messages.data.length === 0;
  const ask = () => {
    if (window.confirm(`Are all ${data!.total} right as they are?`)) all.mutate(space);
  };
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">To check</h1>
        <Link to="/rules" className={LINK_BUTTON}>
          <Settings2 size={16} aria-hidden="true" />
          Rules
        </Link>
      </div>
      <Problem error={error ?? messages.error ?? all.error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
      {isDone && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={CircleCheck}
            title="Nothing to check"
            action={
              <div className="flex flex-wrap gap-2">
                <Link to="/import" className={LINK_BUTTON}>
                  Import a statement
                </Link>
                <Link to="/messages" className={LINK_BUTTON}>
                  Set up bank messages
                </Link>
              </div>
            }
          >
            Payments from statements and bank messages that the app was not sure about wait here.
          </Message>
        </div>
      )}
      {messages.data && messages.data.length > 0 && (
        <Section title="Which account was it?">
          {messages.data.map(item => (
            <MessageRow key={item.id} item={item} />
          ))}
        </Section>
      )}
      {rows.length > 0 && (
        <Section
          title={data!.total === 1 ? 'Is this right?' : `Are these ${data!.total} right?`}
          action={
            data!.total > 1 && (
              <Button small disabled={all.isPending} onClick={ask}>
                All are right
              </Button>
            )
          }
        >
          {rows.map(row => (
            <ReviewRow key={row.id} row={row} />
          ))}
        </Section>
      )}
    </div>
  );
}

function ReviewRow({ row }: { row: Transaction }) {
  const confirm = useConfirmReview();
  const categories = useCategories(row.spaceId);
  const [category, setCategory] = useState(row.category);
  const [always, setAlways] = useState(false);
  const names = categories.data?.[row.type === 'income' ? 'income' : 'expense'] ?? [];
  const hasCategory = (row.type === 'expense' || row.type === 'income') && !row.parts && !row.refundOf;
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start gap-3">
        <CategoryIcon name={hasCategory ? category : ''} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{row.description}</p>
          <p className="text-small break-words text-muted">
            {formatDay(row.date)}, {accountOf(row)}
            {row.bankText && row.bankText !== row.description && `, “${row.bankText}”`}
          </p>
        </div>
        <Amount value={row.amount} foreign={row.foreign} format="signed" className="shrink-0 font-semibold" />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:pl-12">
        {hasCategory && (
          <select
            aria-label={`Category for ${row.description}`}
            value={category}
            onChange={event => setCategory(event.target.value)}
            className={`${BOX} min-w-0 flex-1 basis-40`}
          >
            {[...new Set([...names, category])].map(name => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
        <Button
          look="main"
          disabled={confirm.isPending}
          aria-label={`${row.description} is right`}
          onClick={() =>
            confirm.mutate({
              id: row.id,
              ...(hasCategory && { category }),
              ...(always && { always: row.description }),
            })
          }
        >
          <Check size={16} />
          Right
        </Button>
      </div>
      {hasCategory && (
        <label className="flex min-h-6 cursor-pointer items-center gap-2.5 text-small sm:pl-12">
          <input
            type="checkbox"
            checked={always}
            onChange={event => setAlways(event.target.checked)}
            className="size-4 shrink-0 accent-(--accent)"
          />
          Always put “{row.description}” into {category}
        </label>
      )}
      <Problem error={confirm.error} />
    </div>
  );
}

function MessageRow({ item }: { item: WaitingMessage }) {
  const accounts = useAccounts('all');
  const place = usePlaceMessage();
  const ignore = useIgnoreMessage();
  const usable =
    accounts.data?.filter(
      account =>
        account.canEdit &&
        !account.foreign &&
        !account.holds &&
        ['bank', 'card', 'cash', 'other'].includes(account.kind)
    ) ?? [];
  const [accountId, setAccountId] = useState('');
  const busy = place.isPending || ignore.isPending;
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{item.payee}</p>
          <p className="text-small text-muted">
            {formatDay(item.date)},{' '}
            {item.ending ? `account or card ending ${item.ending}` : 'the message named no account'}
          </p>
        </div>
        <Amount value={item.amount} format="signed" className="shrink-0 font-semibold" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`Account for ${item.payee}`}
          value={accountId}
          onChange={event => setAccountId(event.target.value)}
          className={`${BOX} min-w-0 flex-1 basis-40`}
        >
          <option value="">Choose the account</option>
          {usable.map(account => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.spaceName})
            </option>
          ))}
        </select>
        <Button look="main" disabled={busy || !accountId} onClick={() => place.mutate({ id: item.id, accountId })}>
          Save
        </Button>
        <Button disabled={busy} onClick={() => ignore.mutate(item.id)}>
          <X size={16} />
          Leave out
        </Button>
      </div>
      {item.ending && accountId && (
        <p className="text-small text-muted">Messages about {item.ending} go there by themselves from now on.</p>
      )}
      <Problem error={accounts.error ?? place.error ?? ignore.error} />
    </div>
  );
}
