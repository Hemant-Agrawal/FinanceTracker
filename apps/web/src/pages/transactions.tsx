import type { SortKey, Transaction } from '@richebutler/contract';
import { RewardOf } from '@/ui/reward';
import { canRepeat, useAdd } from '@/layout/add';
import { AccountLink } from '@/ui/account-link';
import {
  ArrowLeftRight,
  CircleHelp,
  HandCoins,
  House,
  Paperclip,
  Pencil,
  Repeat,
  Search,
  SearchX,
  Sparkles,
  Split,
  Undo2,
  Upload,
  WalletCards,
} from 'lucide-react';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  useCurrentUser,
  useDeleteTransaction,
  useRestoreTransaction,
  useRewards,
  useTransaction,
  useTransactions,
  useUpdateEntry,
} from '@/data/api';
import { formatDay, formatFullDay } from '@/lib/date';
import { entrySlug } from '@/lib/slug';
import { PHONE, useMedia } from '@/lib/media';
import { accountOf, categoryOf, fixedName, spaceTitle, categoryTitle } from '@/lib/wording';
import { EntryDialog, toEntry } from '@/pages/entry-dialog';
import { EntryExtras } from '@/pages/entry-extras';
import { LoanPaymentActions, paymentLabel } from '@/pages/loan-payments';
import { RefundActions } from '@/pages/refund-actions';
import { ShareActions } from '@/pages/share-actions';
import { FilterButton, QuickFilters } from '@/pages/transaction-filters';
import { NO_FILTERS, useTransactionQuery } from '@/pages/transaction-query';
import { Amount } from '@/ui/amount';
import { AvatarStack } from '@/ui/avatar';
import { Badge } from '@/ui/badge';
import { Button, LINK_BUTTON } from '@/ui/button';
import { EntryIcon, EntryIconHint } from '@/ui/entry-icon';
import { CategoryIcon } from '@/ui/category-icon';
import { DataTable, type Column } from '@/ui/data-table';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { Hint } from '@/ui/hint';
import { Message } from '@/ui/message';
import { TagMark } from '@/ui/tag-input';
import { directionOf, TransactionAmount } from '@/ui/transaction-amount';
import { rich, t } from '@/lib/i18n';
import { ToCheck } from '@/ui/to-check';

/** Enough to open one. */
type Linked = Pick<Transaction, 'id' | 'description' | 'date'>;

const ROWS = { in: 'row-in', out: 'row-out', moved: 'row-moved' };

/** What is special about a transaction, such as that it is split. Most have none. */
function Badges({ row, ...look }: { row: Transaction; small?: boolean; tight?: boolean }) {
  const found: ComponentProps<typeof Badge>[] = [];
  if (row.needsReview) found.push({ icon: CircleHelp, label: t('To check'), isDue: true });
  if (row.split) {
    const { name } = row.split;
    found.push({ icon: Split, label: name, title: t('Split in {name}', { name }) });
  }
  if (row.family) found.push({ icon: House, label: row.family, title: t('For {family}', { family: row.family }) });
  else if (row.acrossSpaces && row.type === 'transfer')
    found.push({ icon: ArrowLeftRight, label: t('Between spaces') });
  if (row.refunded > 0) found.push({ icon: Undo2, label: t('Money came back') });
  const paid = row.loanPayment?.kind;
  if (paid) found.push({ icon: HandCoins, label: paymentLabel(paid) });
  return found.map(badge => <Badge key={badge.label} {...badge} {...look} />);
}

function FilesMark({ row }: { row: Transaction }) {
  if (row.files === 0) return null;
  return (
    <span className="inline-flex shrink-0 text-muted">
      <Paperclip size={14} aria-hidden="true" />
      <span className="sr-only">{row.files === 1 ? t('1 file') : t('{files} files', { files: row.files })}</span>
    </span>
  );
}

function TagMarks({ tags }: { tags: string[] }) {
  return (
    <>
      {tags.slice(0, 2).map(name => (
        <TagMark key={name} name={name} />
      ))}
      {tags.length > 2 && <span className="shrink-0 text-small text-muted">+{tags.length - 2}</span>}
    </>
  );
}

const MACHINES = { ai: 'AI', import: t('Import'), message: t('Bank message') };

function AddedBy({ row }: { row: Transaction }) {
  return (
    <span className="inline-flex items-center gap-1 align-top text-muted">
      {row.addedBy === 'ai' && <Sparkles size={14} aria-hidden="true" className="text-accent" />}
      {row.addedBy === 'user'
        ? row.addedByName
        : t('{value} for {addedByName}', { value: MACHINES[row.addedBy], addedByName: row.addedByName })}
    </span>
  );
}

/** Leads to the expense this money came back for, and says which one under the mouse. */
function RefundLink({ row, onOpen }: { row: Transaction; onOpen: (row: Linked) => void }) {
  const { refundOf } = row;
  if (!refundOf) return null;
  return (
    <Hint
      text={
        <>
          <span className="block text-small opacity-75">{t('Refund for')}</span>
          <span className="block font-semibold">{refundOf.description}</span>
          <span className="block">
            {formatFullDay(refundOf.date)}, <Amount value={refundOf.amount} format="signed" />
          </span>
        </>
      }
    >
      <button
        type="button"
        aria-label={t('Refund for {description}, {date}', {
          description: refundOf.description,
          date: formatFullDay(refundOf.date),
        })}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-hover text-gain hover:bg-gain hover:text-surface"
        onClick={() => onOpen(refundOf)}
      >
        <Undo2 size={14} aria-hidden="true" />
      </button>
    </Hint>
  );
}

/** Everyone it concerns, with how many when it is more than the person themself. */
function People({ row }: { row: Transaction }) {
  const { people } = row;
  return (
    <Hint
      text={
        <>
          {row.split && <span className="block text-small opacity-75">{row.split.name}</span>}
          {people.map((name, index) => (
            <span key={`${name}${index}`} className="block">
              {name}
            </span>
          ))}
        </>
      }
    >
      <span className="inline-flex items-center gap-2 align-middle">
        <AvatarStack names={people} />
        {people.length > 1 && <span className="font-medium text-muted">{people.length}</span>}
        <span className="sr-only">{people.join(', ')}</span>
      </span>
    </Hint>
  );
}

/** Money that moved shows both ends, because it has no category. */
function Place({ row }: { row: Transaction }) {
  const from = (
    <AccountLink id={row.accountId} hasTab>
      {accountOf(row)}
    </AccountLink>
  );
  if (row.type !== 'transfer') return from;
  return (
    <>
      {from} →{' '}
      <AccountLink id={row.targetId} hasTab>
        {categoryOf(row)}
      </AccountLink>
    </>
  );
}

const columns = (
  open: (row: Linked) => void,
  repeat: (row: Transaction) => void,
  hasRewards: boolean
): Column<Transaction, SortKey>[] => [
  { label: t('Date'), sort: 'date', cell: row => formatFullDay(row.date), className: 'whitespace-nowrap' },
  {
    label: t('Description'),
    sort: 'description',
    cell: row => (
      <span className="flex items-center gap-2.5">
        <EntryIconHint row={row} small />
        <button className="max-w-72 truncate text-left font-semibold hover:underline" onClick={() => open(row)}>
          {fixedName(row.description)}
        </button>
        <RefundLink row={row} onOpen={open} />
        <Badges row={row} tight />
        <FilesMark row={row} />
        <TagMarks tags={row.tags} />
      </span>
    ),
  },
  { label: t('Account'), sort: 'account', cell: row => <Place row={row} /> },
  { label: t('People'), cell: row => <People row={row} />, className: 'whitespace-nowrap' },
  ...(hasRewards
    ? [
        {
          label: t('Reward'),
          cell: (row: Transaction) => <RewardOf row={row} />,
          alignRight: true,
          className: 'max-xl:hidden',
        },
      ]
    : []),
  {
    label: t('Amount'),
    sort: 'amount',
    cell: row => (
      <span className="relative">
        {canRepeat(row) && (
          <button
            type="button"
            title={t('Repeat')}
            aria-label={t('Repeat {name}', { name: row.description })}
            onClick={() => repeat(row)}
            className="absolute top-1/2 right-full mr-1 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-control bg-surface text-muted opacity-0 shadow-float transition-opacity group-hover:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100 pointer-coarse:hidden"
          >
            <Repeat size={14} aria-hidden="true" />
          </button>
        )}
        <TransactionAmount row={row} />
      </span>
    ),
    alignRight: true,
    className: 'whitespace-nowrap',
  },
];

export function TransactionsPage() {
  const { query, update, opened: link, open, isReady } = useTransactionQuery();
  const isPhone = useMedia(PHONE);
  // Phones grow one long list instead of turning pages.
  const { data, isPlaceholderData, error } = useTransactions(
    isPhone ? { ...query, page: 1, pageSize: query.page * query.pageSize } : query,
    isReady
  );
  // It may be on another page of the list, such as the expense a refund belongs to.
  const listed = data?.rows.find(row => row.id === link || entrySlug(row) === link);
  const single = useTransaction(listed ? undefined : link);
  const opened = link ? (listed ?? single.data) : undefined;
  const [deleted, setDeleted] = useState<Transaction>();
  const [editing, setEditing] = useState<Transaction>();
  const [changed, setChanged] = useState<Transaction>();
  const add = useAdd();
  const { features } = useCurrentUser();
  // Only for someone who entered the rates of a card.
  const hasRewards = (useRewards('all').data?.some(card => card.plan) ?? false) && features.rewards;
  const putBack = useUpdateEntry();
  const restore = useRestoreTransaction();
  const { spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const filtered = Object.entries(query).some(
    ([name, value]) =>
      !['sort', 'direction', 'page', 'pageSize'].includes(name) &&
      value !== undefined &&
      value !== '' &&
      value !== 'all'
  );

  const sortBy = (key: SortKey) => {
    const flipped = query.direction === 'asc' ? 'desc' : 'asc';
    const first = key === 'date' || key === 'amount' ? 'desc' : 'asc';
    update({ sort: key, dir: key === query.sort ? flipped : first });
  };

  return (
    // A phone held sideways is too low for a table that scrolls inside the page.
    <div className="flex flex-col gap-3 md:tall:h-full">
      <div className="flex min-h-(--control-h) shrink-0 items-center justify-between gap-2">
        <h1 className="text-title font-bold">{t('Transactions')}</h1>
        {canAdd && (
          <Link to="/import" className={LINK_BUTTON}>
            <Upload size={16} aria-hidden="true" />
            {t('Import')}
          </Link>
        )}
      </div>
      <Problem error={error ?? single.error ?? restore.error ?? putBack.error} />
      <ToCheck />
      {changed && (
        <p role="status" className="text-muted">
          {rich('Changed {description}. {button}', {
            description: changed.description,
            button: (
              <button
                className="font-semibold text-accent underline underline-offset-4"
                onClick={() =>
                  putBack.mutate(
                    { id: changed.id, entry: toEntry(changed) },
                    { onSuccess: () => setChanged(undefined) }
                  )
                }
              >
                {t('Undo')}
              </button>
            ),
          })}
        </p>
      )}
      {deleted && (
        <p role="status" className="text-muted">
          {rich('Deleted {description}. {button}', {
            description: deleted.description,
            button: (
              <button
                className="font-semibold text-accent underline underline-offset-4"
                onClick={() => restore.mutate(deleted.id, { onSuccess: () => setDeleted(undefined) })}
              >
                {t('Undo')}
              </button>
            ),
          })}
        </p>
      )}
      <DataTable
        label={t('Transactions')}
        columns={columns(open, row => add({ repeat: row }), hasRewards)}
        rowClass={row => {
          const look = directionOf(row);
          return look ? ROWS[look] : 'hover:bg-hover';
        }}
        onRow={row => open(row)}
        data={data}
        updating={isPlaceholderData}
        sort={{ key: query.sort, direction: query.direction }}
        onSort={sortBy}
        pageSize={query.pageSize}
        onPage={page => update({ page: String(page) })}
        onPageSize={size => update({ size: String(size) })}
        onLoadMore={() => update({ page: String(query.page + 1) }, true)}
        filters={
          <>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t('Search transactions')}</span>
              <Search size={16} aria-hidden="true" className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                placeholder={t('Search name, category or account')}
                value={query.search}
                onChange={event => update({ q: event.target.value }, true)}
                className="h-(--control-h) w-full rounded-control border border-field-line bg-surface pr-3 pl-8 placeholder:text-muted max-md:text-base"
              />
            </label>
            <FilterButton query={query} onChange={update} total={data?.total} />
            <QuickFilters query={query} onChange={update} />
          </>
        }
        empty={
          filtered ? (
            <Message
              icon={SearchX}
              title={t('No matching transactions')}
              action={<Button onClick={() => update(NO_FILTERS)}>{t('Clear search and filter')}</Button>}
            >
              {t('Try a shorter word, or fewer filters.')}
            </Message>
          ) : (
            <Message icon={WalletCards} title={t('No transactions yet')}>
              {t('Transactions you add or import into this space appear here.')}
            </Message>
          )
        }
        phoneRow={row => (
          <button className="flex w-full items-center gap-3 px-4 py-2 text-left" onClick={() => open(row)}>
            <EntryIcon row={row} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold">
                <span className="truncate">{fixedName(row.description)}</span>
                {row.refundOf && <Badge icon={Undo2} label={t('Refund')} small />}
                <Badges row={row} small />
                <FilesMark row={row} />
              </p>
              <p className="truncate text-small text-muted">
                {row.type === 'transfer'
                  ? `${row.account}, ${categoryOf(row)}`
                  : `${categoryOf(row)}, ${accountOf(row)}`}
                {spaces
                  .filter(item => item.id === row.spaceId && item.kind !== 'private')
                  .map(item => `, ${item.name}`)}
                {row.tags.map(name => `, #${name}`)}
              </p>
            </div>
            {row.people.length > 1 && (
              <span className="shrink-0">
                <AvatarStack names={row.people} shown={2} />
                <span className="sr-only">{row.people.join(', ')}</span>
              </span>
            )}
            <div className="shrink-0 text-right">
              <TransactionAmount row={row} />
              <p className="text-small text-muted">{formatDay(row.date)}</p>
              <RewardOf row={row} className="block text-small" />
            </div>
          </button>
        )}
      />
      <EntryDialog
        key={editing?.id}
        row={editing}
        open={editing !== undefined}
        onOpenChange={() => setEditing(undefined)}
        onSaved={() => {
          setDeleted(undefined);
          setChanged(editing);
        }}
      />
      <DetailsDrawer
        row={opened}
        onClose={() => open(undefined)}
        onOpen={open}
        onRepeat={row => {
          open(undefined);
          add({ repeat: row });
        }}
        onEdit={row => {
          open(undefined);
          setEditing(row);
        }}
        onDeleted={row => {
          open(undefined);
          setChanged(undefined);
          setDeleted(row);
        }}
      />
    </div>
  );
}

interface DetailsDrawerProps {
  row: Transaction | undefined;
  onClose: () => void;
  /** Another transaction. */
  onOpen: (row: Linked) => void;
  onRepeat: (row: Transaction) => void;
  onEdit: (row: Transaction) => void;
  onDeleted: (row: Transaction) => void;
}

function DetailsDrawer({ row, onClose, onOpen, onRepeat, onEdit, onDeleted }: DetailsDrawerProps) {
  const remove = useDeleteTransaction();
  const { spaces } = useCurrentUser();
  if (!row) return null;
  const link = (id: string, name: string) => (
    <AccountLink id={id} className="[&:is(a)]:text-accent">
      {name}
    </AccountLink>
  );
  const details: [string, ReactNode][] = [
    [t('Date'), formatFullDay(row.date)],
    [row.type === 'transfer' ? t('From') : t('Account'), link(row.accountId, accountOf(row))],
    ...(row.type === 'transfer'
      ? [[t('To'), link(row.targetId, categoryOf(row))] as [string, ReactNode]]
      : row.parts
        ? []
        : [[t('Category'), categoryOf(row)] as [string, ReactNode]]),
    ...(row.reward ? [[t('Reward'), <RewardOf key="reward" row={row} />] as [string, ReactNode]] : []),
    [t('Space'), spaceTitle(spaces.find(item => item.id === row.spaceId)?.name ?? '')],
    ...(row.people.length > 1 ? [[t('People'), row.people.join(', ')] as [string, ReactNode]] : []),
    ...(row.bankText ? [[t('Bank wrote'), row.bankText] as [string, ReactNode]] : []),
  ];
  return (
    <Dialog title={fixedName(row.description)} open onOpenChange={onClose} side>
      <p className="text-title font-semibold">
        <TransactionAmount row={row} />
      </p>
      <p className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
        <Badges row={row} />
      </p>
      {row.foreign && row.type !== 'transfer' && (
        <p className="text-muted">
          {rich('Worth {amount} on that day', { amount: <Amount value={Math.abs(row.amount)} /> })}
        </p>
      )}
      {row.type === 'transfer' && (row.foreign ?? row.received) && (
        <p className="text-muted">
          {rich('{amount} arrived', { amount: <Amount value={row.amount} foreign={row.received} /> })}
        </p>
      )}
      <dl className="mt-3 divide-y divide-line">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
          </div>
        ))}
        {row.parts?.map(part => (
          <div key={part.category} className="flex justify-between gap-4 py-2">
            <dt className="flex items-center gap-2">
              <CategoryIcon name={part.category} spaceId={row.spaceId} small />
              {categoryTitle(part.category)}
            </dt>
            <dd className="font-medium">
              <Amount value={part.amount} />
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-muted">{t('Added by')}</dt>
          <dd>
            <AddedBy row={row} />
          </dd>
        </div>
      </dl>
      <EntryExtras key={`${row.id}more`} row={row} />
      <LoanPaymentActions key={`${row.id}loan`} row={row} />
      <RefundActions key={`${row.id}back`} row={row} onDone={onClose} onOpen={onOpen} />
      {!row.refundOf && !row.parts && row.refunded === 0 && <ShareActions key={row.id} row={row} onDone={onClose} />}
      {row.acrossSpaces && !row.family && (
        <p className="text-small text-muted">
          {t('Money moved between spaces. Deleting it removes both sides. To change it, delete it and add it again.')}
        </p>
      )}
      <Problem error={remove.error} />
      {row.canEdit && (
        <div className="sticky -bottom-5 -mx-5 mt-5 -mb-5 flex gap-2 border-t border-line bg-surface px-5 py-3">
          {row.split ? (
            <Link to={`/splitting/${row.split.groupId}`} className={`${LINK_BUTTON} flex-1`}>
              <Pencil size={16} aria-hidden="true" />
              {t('Edit in {name}', { name: row.split.name })}
            </Link>
          ) : (
            <>
              {row.type !== 'opening' && !row.acrossSpaces && !row.refundOf && (
                <Button look="main" className="flex-1" disabled={remove.isPending} onClick={() => onEdit(row)}>
                  <Pencil size={16} aria-hidden="true" />
                  {t('Edit')}
                </Button>
              )}
              {canRepeat(row) && (
                <Button disabled={remove.isPending} onClick={() => onRepeat(row)}>
                  <Repeat size={16} aria-hidden="true" />
                  {t('Repeat')}
                </Button>
              )}
              <Button
                className="text-loss"
                disabled={remove.isPending}
                onClick={() => remove.mutate(row.id, { onSuccess: () => onDeleted(row) })}
              >
                {t('Delete')}
              </Button>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}
