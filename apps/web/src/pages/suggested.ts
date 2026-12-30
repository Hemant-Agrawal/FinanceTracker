import { useState } from 'react';
import { useCategories, useSuggestedCategory } from '@/data/api';
import { useSettled } from '@/lib/settled';

/** A category that the text suggests, until the person chooses one. */
export function useSuggestedChoice(spaceId: string, kind: 'expense' | 'income', text: string, first = '') {
  const [chosen, choose] = useState(first);
  const names = useCategories(spaceId).data?.[kind];
  const suggested = useSuggestedCategory(spaceId, kind, useSettled(text.trim()));
  // Only one that is on the list.
  const suggestion = names?.find(name => name === suggested.data?.category) ?? '';
  return { category: chosen || suggestion, isSuggested: !chosen && suggestion !== '', choose };
}
