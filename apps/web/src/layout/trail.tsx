import { ArrowLeft, ChevronRight } from 'lucide-react';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTrail, type Crumb } from '@/layout/navigation';
import { t } from '@/lib/i18n';
import { Button } from '@/ui/button';

interface TrailPlace {
  /** Where the page that is open writes its own name. */
  end: HTMLElement | null;
  setEnd: (end: HTMLElement | null) => void;
  /** Whether the page has written its name there. */
  isNamed: boolean;
  setNamed: (isNamed: boolean) => void;
  /** Set by a page that has something open in it, which Back closes first. */
  leave: (() => void) | undefined;
  setLeave: (leave: (() => void) | undefined) => void;
}

const TrailContext = createContext<TrailPlace | null>(null);

export function TrailProvider({ children }: { children: ReactNode }) {
  const [end, setEnd] = useState<HTMLElement | null>(null);
  const [isNamed, setNamed] = useState(false);
  const [leave, keepLeave] = useState<() => void>();
  // React would call a function that it is given as the next state.
  const setLeave = useCallback<TrailPlace['setLeave']>(next => keepLeave(() => next), []);
  return <TrailContext value={{ end, setEnd, isNamed, setNamed, leave, setLeave }}>{children}</TrailContext>;
}

/** The way back, and the path to where someone is. Above every page but the first one. */
export function Trail() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const crumbs = useTrail(pathname);
  const { setEnd, isNamed, leave } = use(TrailContext)!;
  if (pathname === '/') return null;

  const goBack = () => {
    if (leave) return leave();
    // Someone who came with a link has nothing behind them, so Back leads one step up.
    const cameFromHere = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;
    if (cameFromHere) return void navigate(-1);
    const up = crumbs.findLast(crumb => crumb.to && !isHere(crumb, pathname))?.to ?? '/';
    // The page of all dashboards opens the first one, so it would lead right back here.
    void navigate(up === '/dashboards' ? '/' : up);
  };
  // A phone has room for the last two. The rest is in the menu.
  const firstOnPhone = crumbs.length - (isNamed ? 1 : 2);
  return (
    <div className="no-print flex shrink-0 items-center gap-1 px-4 pt-2">
      <Button small look="quiet" onClick={goBack} className="-ml-2 px-2 text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('Back')}
      </Button>
      <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />
      <nav aria-label={t('You are here')} className="min-w-0 flex-1 pl-2">
        <ol className="flex min-w-0 items-center text-small text-muted">
          {crumbs.map((crumb, index) => {
            const isLast = !isNamed && isHere(crumb, pathname);
            return (
              <li
                key={crumb.label}
                className={`flex min-w-0 items-center ${index < firstOnPhone ? 'max-md:hidden' : ''} ${isLast ? '' : 'shrink-0'}`}
              >
                {index > 0 && <Divider isFirstOnPhone={index === firstOnPhone} />}
                {isLast ? (
                  <span aria-current="page" className="truncate px-1 font-semibold text-ink">
                    {crumb.label}
                  </span>
                ) : crumb.to ? (
                  <Link
                    to={crumb.to}
                    onClick={leave}
                    className="inline-flex min-h-(--control-h-small) items-center rounded-control px-1 hover:text-ink hover:underline"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="px-1">{crumb.label}</span>
                )}
              </li>
            );
          })}
          <li ref={setEnd} className="flex min-w-0 items-center empty:hidden" />
        </ol>
      </nav>
    </div>
  );
}

const isHere = ({ to }: Crumb, pathname: string) => to === pathname;

function Divider({ isFirstOnPhone = false }: { isFirstOnPhone?: boolean }) {
  return (
    <ChevronRight size={14} aria-hidden="true" className={`mx-0.5 shrink-0 ${isFirstOnPhone ? 'max-md:hidden' : ''}`} />
  );
}

interface HereProps {
  /** The name of what is open, such as an account. */
  children: string;
  /** What Back does while this is shown, for something without an address of its own. */
  onBack?: () => void;
}

/** The end of the path, for a page whose name is only known once it has loaded. */
export function Here({ children, onBack }: HereProps) {
  const place = use(TrailContext);
  const setLeave = place?.setLeave;
  const setNamed = place?.setNamed;
  useEffect(() => {
    setNamed?.(true);
    return () => setNamed?.(false);
  }, [setNamed]);
  useEffect(() => {
    if (!setLeave || !onBack) return;
    setLeave(onBack);
    return () => setLeave(undefined);
  }, [setLeave, onBack]);
  if (!place?.end) return null;
  return createPortal(
    <>
      <Divider />
      <span aria-current="page" className="truncate px-1 font-semibold text-ink">
        {children}
      </span>
    </>,
    place.end
  );
}
