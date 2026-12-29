import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface MessageProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Empty, no-result and error states. Says what happened and what to do next. */
export function Message({ icon: Icon, title, children, action }: MessageProps) {
  return (
    <div className="flex flex-col items-start gap-1 p-4">
      <Icon size={20} className="mb-1 text-muted" aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      <p className="max-w-prose text-muted">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
