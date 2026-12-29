import { ChevronRight, ListChecks } from 'lucide-react';
import { Link } from 'react-router';
import { useReviewCount } from '@/data/api';
import { rich, t } from '@/lib/i18n';

/** One line about new payments that wait for a look, only when there are any. */
export function ToCheck() {
  const count = useReviewCount();
  if (count === 0) return null;
  return (
    <Link
      to="/review"
      className="flex shrink-0 items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 transition-colors hover:bg-hover"
    >
      <ListChecks size={18} aria-hidden="true" className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        {rich('{strong} to check', {
          strong: <strong>{count === 1 ? t('1 new payment') : t('{count} new payments', { count })}</strong>,
        })}
      </span>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </Link>
  );
}
