import type { NavItem } from '@/layout/navigation';
import { Message } from '@/ui/message';

export function PlannedPage({ item }: { item: NavItem }) {
  return (
    <>
      <h1 className="text-title font-bold">{item.label}</h1>
      <div className="mt-3 rounded-card border border-line bg-surface">
        <Message icon={item.icon} title="Not built yet">
          {item.planned}
        </Message>
      </div>
    </>
  );
}
