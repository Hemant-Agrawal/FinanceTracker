import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import type { EntryType } from '@financetracker/contract';
import { AddSheet } from '@/pages/add-sheet';

export interface AddStart {
  type?: EntryType;
  /** Opens with splitting chosen, for one group when its id is known. */
  split?: { groupId?: string };
}

const AddContext = createContext<((start?: AddStart) => void) | null>(null);

/** Adding money works the same from every page, so the sheet lives above all of them. */
export function AddProvider({ children }: { children: ReactNode }) {
  const [start, setStart] = useState<AddStart>();
  const open = useCallback((next: AddStart = {}) => setStart(next), []);
  return (
    <AddContext value={open}>
      {children}
      <AddSheet start={start} onClose={() => setStart(undefined)} />
    </AddContext>
  );
}

export function useAdd() {
  const add = use(AddContext);
  if (!add) throw new Error('useAdd must be used inside AddProvider');
  return add;
}
