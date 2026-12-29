import type { Dashboard } from '@richebutler/contract';
import { useCallback, useRef, useState } from 'react';
import { queryClient, saveDashboard } from '@/data/api';

const MOST_STEPS = 50;

/**
 * The dashboard as it is on the screen. Each change is saved right away, one after the other, so nothing is lost when
 * the page is left. Undo saves the state before.
 */
export function useDraft(saved: Dashboard) {
  const [draft, setDraft] = useState(saved);
  const [past, setPast] = useState<Dashboard[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const version = useRef(saved.version);
  const wanted = useRef<Dashboard>(undefined);
  const busy = useRef(false);

  const save = useCallback(async (next: Dashboard) => {
    wanted.current = next;
    if (busy.current) return;
    busy.current = true;
    try {
      // Only the newest counts. What was changed while one was on its way is sent after it.
      while (wanted.current) {
        const sending: Dashboard = { ...wanted.current, version: version.current };
        wanted.current = undefined;
        version.current = (await saveDashboard(sending)).version;
        queryClient.setQueryData(['dashboards', sending.id], { ...sending, version: version.current });
        setError(null);
      }
      void queryClient.invalidateQueries({ queryKey: ['dashboards'], exact: true });
    } catch (problem) {
      setError(problem as Error);
    } finally {
      busy.current = false;
    }
  }, []);

  const change = (part: Partial<Dashboard>) => {
    const next = { ...draft, ...part };
    setPast([...past.slice(1 - MOST_STEPS), draft]);
    setDraft(next);
    void save(next);
  };
  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    setPast(past.slice(0, -1));
    setDraft(before);
    void save(before);
  };
  return { draft, change, undo: past.length > 0 ? undo : null, error, retry: () => void save(draft) };
}
