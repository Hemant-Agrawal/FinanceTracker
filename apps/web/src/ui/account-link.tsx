import { SquareArrowOutUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAccounts } from '@/data/api';
import { t } from '@/lib/i18n';
import { slugOf } from '@/lib/slug';

type AccountLinkProps = {
  /** Shown instead of the name. */
  children?: ReactNode;
  className?: string;
  /** With a small button for a new tab, that shows under the mouse. */
  hasTab?: boolean;
} & (
  | { id: string }
  // Names are unique within a space.
  | { name: string; spaceId: string }
);

/** The name of an account, which opens its page. Plain words where there is no page to open, such as "Your share". */
export function AccountLink({ children, className = '', hasTab, ...which }: AccountLinkProps) {
  const { data } = useAccounts('all');
  const account = data?.find(item =>
    'id' in which ? item.id === which.id : item.name === which.name && item.spaceId === which.spaceId
  );
  const text = children ?? account?.name ?? ('name' in which ? which.name : null);
  if (!data || !account) return <span className={className}>{text}</span>;
  const to = `/accounts/${slugOf(account, data)}`;
  const link = (
    <Link to={to} className={`underline-offset-4 hover:underline ${className}`}>
      {text}
    </Link>
  );
  if (!hasTab) return link;
  return (
    <span className="group/account relative xl:whitespace-nowrap">
      {link}
      <Link
        to={to}
        target="_blank"
        rel="noopener"
        title={t('Open in a new tab')}
        aria-label={t('Open {name} in a new tab', { name: account.name })}
        // Over what follows, so nothing keeps a gap for it.
        className="absolute top-1/2 left-full z-10 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-control bg-surface text-muted opacity-0 shadow-float transition-opacity group-hover/account:opacity-100 hover:text-ink focus-visible:opacity-100 pointer-coarse:hidden"
      >
        <SquareArrowOutUpRight size={13} aria-hidden="true" />
      </Link>
    </span>
  );
}
