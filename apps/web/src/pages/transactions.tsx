import type { SortKey, Transaction, TransactionQuery } from '@richebutler/contract';
import { House, Paperclip, Search, SearchX, Sparkles, Split, Tag, Upload, WalletCards, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  useCurrentUser,
  useDeleteTransaction,
  useRestoreTransaction,
  useTransactions,
  useUpdateEntry,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatDay, formatFullDay } from '@/lib/date';
import { PHONE, useMedia } from '@/lib/media';
import { accountOf, categoryOf, fixedName, spaceTitle, categoryTitle } from '@/lib/wording';
import { EntryDialog, toEntry } from '@/pages/entry-dialog';
import { EntryExtras } from '@/pages/entry-extras';
import { RefundActions } from '@/pages/refund-actions';
import { ShareActions } from '@/pages/share-actions';
import { Amount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { DataTable, DEFAULT_PAGE_SIZE, type Column } from '@/ui/data-table';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { TagMark } from '@/ui/tag-input';
import { rich, t } from '@/lib/i18n';
import { SpacePills } from '@/ui/space-pills';
import { ToCheck } from '@/ui/to-check';

const TYPES: { value: TransactionQuery['type']; label: string }[] = [
  { value: 'all', label: t('All') },
  { value: 'expense', label: t('Spent') },
  { value: 'income', label: t('Received') },
  { value: 'transfer', label: t('Moved') },
];

const SORT_KEYS: SortKey[] = ['date', 'description', 'category', 'account', 'amount'];

function TransactionAmount({ row }: { row: Transaction }) {
  return (
    <Amount
      value={row.amount}
      foreign={row.foreign}
      format={row.type === 'transfer' ? 'plain' : 'signed'}
      className="font-semibold"
    />
  );
}

function SharedMark({ row }: { row: Transaction }) {
  const label = row.split
    ? t('Split in {name}', { name: row.split.name })
    : row.family
      ? t('For {family}', { family: row.family })
      : null;
  if (!label) return null;
  const Icon = row.split ? Split : House;
  return (
    <span title={label} className="inline-flex shrink-0 items-center text-muted">
      <Icon size={14} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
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

const columns = (open: (row: Transaction) => void): Column<Transaction, SortKey>[] => [
  {
    label: t('Description'),
    sort: 'description',
    cell: row => (
      <span className="flex items-center gap-2.5">
        <CategoryIcon name={row.type === 'transfer' ? '' : row.category} small />
        <button className="max-w-96 truncate text-left font-semibold hover:underline" onClick={() => open(row)}>
          {fixedName(row.description)}
        </button>
        <SharedMark row={row} />
        <FilesMark row={row} />
        <TagMarks tags={row.tags} />
      </span>
    ),
  },
  { label: t('Date'), sort: 'date', cell: row => formatFullDay(row.date), className: 'whitespace-nowrap' },
  { label: t('Category'), sort: 'category', cell: row => categoryOf(row) },
  { label: t('Account'), sort: 'account', cell: row => accountOf(row) },
  { label: t('Added by'), cell: row => <AddedBy row={row} />, className: 'max-lg:hidden' },
  {
    label: t('Amount'),
    sort: 'amount',
    cell: row => <TransactionAmount row={row} />,
    alignRight: true,
    className: 'whitespace-nowrap',
  },
];

/** The address holds the search, filter, sort and page, so refresh, Back and shared links work. */
function useTransactionQuery() {
  const space = useChosenSpace();
  const [params, setParams] = useSearchParams();
  const positive = (name: string, fallback: number) => {
    const value = Number(params.get(name));
    return Number.isInteger(value) && value > 0 ? value : fallback;
  };
  const day = (name: string) => /^\d{4}-\d{2}-\d{2}$/.exec(params.get(name) ?? '')?.[0];
  const size = positive('size', DEFAULT_PAGE_SIZE);
  const query: TransactionQuery = {
    space,
    search: params.get('q') ?? '',
    type: TYPES.find(item => item.value === params.get('type'))?.value ?? 'all',
    sort: SORT_KEYS.find(key => key === params.get('sort')) ?? 'date',
    direction: params.get('dir') === 'asc' ? 'asc' : 'desc',
    page: positive('page', 1),
    pageSize: [10, 25, 50].includes(size) ? size : DEFAULT_PAGE_SIZE,
    category: params.get('category') || undefined,
    tag: params.get('tag') || undefined,
    from: day('from'),
    to: day('to'),
  };

  /** Any change other than the page itself starts again from page 1. */
  const update = (changes: Record<string, string>, replace = false) =>
    setParams(
      current => {
        const next = new URLSearchParams(current);
        next.delete('page');
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace }
    );

  return { query, update };
}

export function TransactionsPage() {
  const { query, update } = useTransactionQuery();
  const isPhone = useMedia(PHONE);
  // Phones grow one long list instead of turning pages.
  const { data, isPlaceholderData, error } = useTransactions(
    isPhone ? { ...query, page: 1, pageSize: query.page * query.pageSize } : query
  );
  const [opened, setOpened] = useState<Transaction>();
  const [deleted, setDeleted] = useState<Transaction>();
  const [editing, setEditing] = useState<Transaction>();
  const [changed, setChanged] = useState<Transaction>();
  const putBack = useUpdateEntry();
  const restore = useRestoreTransaction();
  const { spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const narrowed = [
    query.category && categoryTitle(query.category),
    query.tag,
    query.from && query.to && t('{from} to {to}', { from: formatFullDay(query.from), to: formatFullDay(query.to) }),
  ].filter(Boolean);
  const clearNarrowed = { category: '', tag: '', from: '', to: '' };
  const filtered = query.search !== '' || query.type !== 'all' || query.space !== 'all' || narrowed.length > 0;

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
          <div className="flex gap-2">
            <Link to="/categories" className={LINK_BUTTON}>
              <Tag size={16} aria-hidden="true" />
              <span className="max-sm:sr-only">{t('Categories')}</span>
            </Link>
            <Link to="/import" className={LINK_BUTTON}>
              <Upload size={16} aria-hidden="true" />
              {t('Import')}
            </Link>
          </div>
        )}
      </div>
      <Problem error={error ?? restore.error ?? putBack.error} />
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
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PillTabs
          label={t('Type')}
          value={query.type}
          options={TYPES}
          onChange={type => update({ type: type === 'all' ? '' : type })}
        />
        <SpacePills />
      </div>
      <DataTable
        label={t('Transactions')}
        columns={columns(setOpened)}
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
            <label className="relative w-full md:w-72">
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
            {narrowed.length > 0 && (
              <Button onClick={() => update(clearNarrowed)}>
                <span className="sr-only">{t('Stop showing only')} </span>
                {narrowed.join(', ')}
                <X size={16} aria-hidden="true" />
              </Button>
            )}
          </>
        }
        empty={
          filtered ? (
            <Message
              icon={SearchX}
              title={t('No matching transactions')}
              action={
                <Button onClick={() => update({ q: '', type: '', ...clearNarrowed })}>
                  {t('Clear search and filter')}
                </Button>
              }
            >
              {t('Try a shorter word, or look in another space.')}
            </Message>
          ) : (
            <Message icon={WalletCards} title={t('No transactions yet')}>
              {t('Transactions you add or import into this space appear here.')}
            </Message>
          )
        }
        phoneRow={row => (
          <button className="flex w-full items-center gap-3 px-4 py-2 text-left" onClick={() => setOpened(row)}>
            <CategoryIcon name={row.type === 'transfer' ? '' : row.category} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold">
                <span className="truncate">{fixedName(row.description)}</span>
                <SharedMark row={row} />
                <FilesMark row={row} />
              </p>
              <p className="truncate text-small text-muted">
                {row.type === 'transfer'
                  ? `${row.account}, ${categoryOf(row)}`
                  : `${categoryOf(row)}, ${accountOf(row)}`}
                {row.tags.map(name => `, #${name}`)}
              </p>
            </div>
            <div className="text-right">
              <TransactionAmount row={row} />
              <p className="text-small text-muted">{formatDay(row.date)}</p>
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
      <DetailsDialog
        row={opened}
        onClose={() => setOpened(undefined)}
        onEdit={row => {
          setOpened(undefined);
          setEditing(row);
        }}
        onDeleted={row => {
          setOpened(undefined);
          setChanged(undefined);
          setDeleted(row);
        }}
      />
    </div>
  );
}

interface DetailsDialogProps {
  row: Transaction | undefined;
  onClose: () => void;
  onEdit: (row: Transaction) => void;
  onDeleted: (row: Transaction) => void;
}

function DetailsDialog({ row, onClose, onEdit, onDeleted }: DetailsDialogProps) {
  const remove = useDeleteTransaction();
  const { spaces } = useCurrentUser();
  if (!row) return null;
  const details = [
    [t('Date'), formatFullDay(row.date)],
    [row.type === 'transfer' ? t('From') : t('Account'), accountOf(row)],
    ...(row.parts ? [] : [[row.type === 'transfer' ? t('To') : t('Category'), categoryOf(row)]]),
    [t('Space'), spaceTitle(spaces.find(item => item.id === row.spaceId)?.name ?? '')],
    ...(row.bankText ? [[t('Bank wrote'), row.bankText]] : []),
  ];
  return (
    <Dialog title={fixedName(row.description)} open onOpenChange={onClose}>
      <p className="text-title font-semibold">
        <TransactionAmount row={row} />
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
              <CategoryIcon name={part.category} small />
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
      <RefundActions key={`${row.id}back`} row={row} onDone={onClose} />
      {!row.refundOf && !row.parts && row.refunded === 0 && <ShareActions key={row.id} row={row} onDone={onClose} />}
      {row.acrossSpaces && !row.family && (
        <p className="text-small text-muted">
          {t('Money moved between spaces. Deleting it removes both sides. To change it, delete it and add it again.')}
        </p>
      )}
      <Problem error={remove.error} />
      {row.canEdit && !row.split && (
        <div className="mt-3 flex gap-2">
          {row.type !== 'opening' && !row.acrossSpaces && !row.refundOf && (
            <Button disabled={remove.isPending} onClick={() => onEdit(row)}>
              {t('Change')}
            </Button>
          )}
          <Button
            className="text-loss"
            disabled={remove.isPending}
            onClick={() => remove.mutate(row.id, { onSuccess: () => onDeleted(row) })}
          >
            {t('Delete')}
          </Button>
        </div>
      )}
    </Dialog>
  );
}
