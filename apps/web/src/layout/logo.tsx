import { APP_NAME } from '@/config';

/** The picture with the name. Wherever both show, they look the same. */
export function Logo() {
  return (
    <span className="flex min-w-0 items-center gap-2 text-section font-bold">
      <img src="/icon.svg" alt="" className="size-8 shrink-0" />
      <span className="truncate">{APP_NAME}</span>
    </span>
  );
}
