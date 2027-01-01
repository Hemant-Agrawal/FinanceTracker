import { Logo } from '@/layout/logo';
import { useMenuFolded } from '@/layout/sidebar';
import { PHONE, useMedia } from '@/lib/media';
import { Skeleton } from '@/ui/skeleton';

/** The frame of the app while it asks who is there. Only for a browser in which someone was signed in before. */
export function ShellSkeleton() {
  const isPhone = useMedia(PHONE);
  const folded = useMenuFolded();
  return (
    <div className="flex h-dvh flex-col">
      <div className="flex h-(--topbar-h) shrink-0 items-center border-b border-line bg-surface px-4">
        {isPhone ? <img src="/icon.svg" alt="" className="size-8" /> : <Logo />}
      </div>
      <div className="flex min-h-0 flex-1">
        {!isPhone && (
          <div
            className="flex shrink-0 flex-col gap-4 border-r border-line bg-surface px-5 pt-5"
            style={{ width: folded ? 'var(--menu-w-folded)' : 'var(--menu-w)' }}
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="skeleton h-5 w-full" />
            ))}
          </div>
        )}
        <div className="min-w-0 flex-1 overflow-hidden p-4">
          <Skeleton look="page" />
        </div>
      </div>
      {isPhone && <div className="h-(--bottombar-h) shrink-0 border-t border-line bg-surface" />}
    </div>
  );
}
