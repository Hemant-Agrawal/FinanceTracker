import type { SortKey, TransactionMark, TransactionQuery } from '@richebutler/contract';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useAccounts, useCurrentUser } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { entrySlug, findBySlug, isId, slugOf } from '@/lib/slug';
import { DEFAULT_PAGE_SIZE } from '@/ui/data-table';

const TYPES: TransactionQuery['type'][] = ['all', 'expense', 'income', 'transfer'];
const SORT_KEYS: SortKey[] = ['date', 'description', 'account', 'amount'];
const MARKS: TransactionMark[] = ['split', 'family', 'refund', 'files', 'review'];

const NOBODY = '00000000-0000-0000-0000-000000000000';

/** What the address calls each filter. Amounts are in rupees there, so a link can be read. */
export type Changes = Partial<
  Record<
    | 'q'
    | 'space'
    | 'type'
    | 'category'
    | 'account'
    | 'tag'
    | 'only'
    | 'from'
    | 'to'
    | 'when'
    | 'min'
    | 'max'
    | 'sort'
    | 'dir'
    | 'size',
    string | string[]
  >
> & { page?: string };

export const NO_FILTERS: Changes = {
  q: '',
  space: '',
  type: '',
  category: [],
  account: [],
  tag: [],
  only: [],
  from: '',
  to: '',
  min: '',
  max: '',
};

/** The address holds the search, filters, sort and page, so refresh, Back and shared links work. */
export function useTransactionQuery() {
  const space = useChosenSpace();
  const [params, setParams] = useSearchParams();
  const { spaces } = useCurrentUser();
  const accounts = useAccounts('all').data;
  const positive = (name: string, fallback: number) => {
    const value = Number(params.get(name));
    return Number.isInteger(value) && value > 0 ? value : fallback;
  };
  const day = (name: string) => /^\d{4}-\d{2}-\d{2}$/.exec(params.get(name) ?? '')?.[0];
  const several = (name: string) => {
    const found = [...new Set(params.getAll(name).filter(Boolean))];
    return found.length > 0 ? found : undefined;
  };
  const paise = (name: string) => {
    const text = params.get(name);
    const value = Math.round(Number(text) * 100);
    return text && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
  };
  const only = several('only')?.filter((item): item is TransactionMark => MARKS.some(mark => mark === item));
  const size = positive('size', DEFAULT_PAGE_SIZE);
  const query: TransactionQuery = {
    space,
    search: params.get('q') ?? '',
    type: TYPES.find(item => item === params.get('type')) ?? 'all',
    sort: SORT_KEYS.find(key => key === params.get('sort')) ?? 'date',
    direction: params.get('dir') === 'asc' ? 'asc' : 'desc',
    page: positive('page', 1),
    pageSize: [10, 25, 50].includes(size) ? size : DEFAULT_PAGE_SIZE,
    category: several('category'),
    // One that is gone finds nothing, instead of everything.
    account: several('account')?.map(slug => findBySlug(accounts ?? [], slug)?.id ?? NOBODY),
    tag: several('tag'),
    only: only?.length ? only : undefined,
    from: day('from'),
    to: day('to'),
    min: paise('min'),
    max: paise('max'),
  };

  /** Accounts and spaces stand in the address by name. */
  const nameOf = (param: string, value: string) => {
    const items = param === 'account' ? accounts : param === 'space' ? spaces : undefined;
    const found = items?.find(item => item.id === value);
    return found ? slugOf<{ id: string; name: string }>(found, items!) : value;
  };

  /** Any change other than the page itself starts again from page 1. */
  const update = (changes: Changes, replace = false) =>
    setParams(
      current => {
        const next = new URLSearchParams(current);
        next.delete('page');
        for (const [name, value] of Object.entries(changes)) {
          next.delete(name);
          for (const item of [value].flat()) if (item) next.append(name, nameOf(name, item));
        }
        return next;
      },
      { replace }
    );

  // Links from before, and those that only know an id, are changed to names.
  const hasIds = ['account', 'space'].some(name => params.getAll(name).some(isId));
  useEffect(() => {
    if (!hasIds || !accounts) return;
    setParams(
      current => {
        const next = new URLSearchParams(current);
        for (const name of ['account', 'space']) {
          next.delete(name);
          const items: { id: string; name: string }[] = name === 'account' ? accounts : spaces;
          for (const value of current.getAll(name)) {
            const found = findBySlug(items, value);
            // What is gone keeps a word that finds nothing.
            next.append(name, found ? slugOf(found, items) : isId(value) ? 'gone' : value);
          }
        }
        return next;
      },
      { replace: true }
    );
  }, [hasIds, accounts, spaces, setParams]);

  /** Turns the page and keeps everything else. */
  const turn = (page: number) =>
    setParams(current => {
      const next = new URLSearchParams(current);
      next.set('page', String(page));
      return next;
    });

  /** Someone chose to see every day, where a page starts with only this year. */
  const isAnyTime = params.get('when') === 'all';

  /** Which accounts the names mean is known once their list is there. */
  const isReady = accounts !== undefined || !params.has('account');

  /** The transaction that is open next to the list. A link can point to it, and Back closes it. */
  const opened = params.get('open') ?? undefined;
  const open = (row: Parameters<typeof entrySlug>[0] | undefined) =>
    setParams(
      current => {
        const next = new URLSearchParams(current);
        if (row) next.set('open', entrySlug(row));
        else next.delete('open');
        return next;
      },
      { replace: row === undefined }
    );

  return { query, update, turn, isAnyTime, opened, open, isReady };
}
