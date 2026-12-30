import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import type { Account, EntryType, Transaction } from '@richebutler/contract';
import { useSearchParams } from 'react-router';
import type { Receipt } from '@/lib/receipt';
import type { Pick } from '@/pages/split-with';
import { AddSheet } from '@/pages/add-sheet';
import { SplitSheet } from '@/pages/split-sheet';

/** What is known already, such as what was typed before someone chose to split it. */
export interface SplitStart {
  groupId?: string;
  friends?: Pick[];
  amount?: string;
  description?: string;
  category?: string;
  day?: string;
  accountId?: string;
}

export interface AddStart {
  type?: EntryType;
  /** Opens the window for splitting instead, for one group when its id is known. */
  split?: SplitStart;
  /** Opens with this account chosen. */
  account?: Account;
  /** The same again, for today. */
  repeat?: Transaction;
  /** What was read from a receipt. */
  receipt?: Receipt;
}

const AddContext = createContext<((start?: AddStart) => void) | null>(null);

/** A split belongs to its group, and one half of money moved between spaces is not the whole. */
export const canRepeat = (row: Transaction) =>
  row.canEdit && row.type !== 'opening' && !row.split && !row.acrossSpaces && !row.refundOf;

/** Adding money works the same from every page, so the sheet lives above all of them. */
export function AddProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  // The shortcuts of the installed app start here.
  const [start, setStart] = useState<AddStart | undefined>(() => {
    const type = params.get('add');
    return type === 'expense' || type === 'income' ? { type } : undefined;
  });
  const close = () => {
    setStart(undefined);
    if (params.has('add')) setParams({}, { replace: true });
  };
  const open = useCallback((next: AddStart = {}) => setStart(next), []);
  return (
    <AddContext value={open}>
      {children}
      <AddSheet start={start?.split ? undefined : start} onClose={close} onSplit={split => open({ split })} />
      {start?.split && <SplitSheet start={start} onClose={close} />}
    </AddContext>
  );
}

export function useAdd() {
  const add = use(AddContext);
  if (!add) throw new Error('useAdd must be used inside AddProvider');
  return add;
}
