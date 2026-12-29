import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import type { EntryType } from '@richebutler/contract';
import { useSearchParams } from 'react-router';
import type { Receipt } from '@/lib/receipt';
import { AddSheet } from '@/pages/add-sheet';

export interface AddStart {
  type?: EntryType;
  /** Opens with splitting chosen, for one group when its id is known. */
  split?: { groupId?: string };
  /** What was read from a receipt. */
  receipt?: Receipt;
}

const AddContext = createContext<((start?: AddStart) => void) | null>(null);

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
      <AddSheet start={start} onClose={close} />
    </AddContext>
  );
}

export function useAdd() {
  const add = use(AddContext);
  if (!add) throw new Error('useAdd must be used inside AddProvider');
  return add;
}
