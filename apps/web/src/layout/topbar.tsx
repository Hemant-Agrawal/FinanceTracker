import { Bell, ChevronDown, Eye, EyeOff, Plus, Settings } from 'lucide-react';
import { NavLink } from 'react-router';
import { useCurrentUser, useUnreadCount } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { useAdd } from '@/layout/add';
import { ProfileMenu } from '@/layout/profile-menu';
import { usePreferences } from '@/lib/preferences';
import { Button } from '@/ui/button';
import { ChoiceMenu } from '@/ui/choice-menu';

const ICON_LINK =
  'relative inline-flex size-(--control-h) shrink-0 items-center justify-center rounded-control transition-colors hover:bg-hover aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent';

export function Topbar() {
  const { setSpace, amountsHidden, toggleAmounts } = usePreferences();
  const { spaces } = useCurrentUser();
  const space = useChosenSpace();
  const unread = useUnreadCount();
  const add = useAdd();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const options = [
    { value: 'all', label: 'All my money', hint: 'Every space you belong to' },
    ...spaces.map(item => ({
      value: item.id,
      label: item.name,
      hint:
        item.kind === 'private'
          ? 'Only you can see this'
          : `Shared, you are ${item.role === 'viewer' ? 'a' : 'an'} ${item.role}`,
    })),
  ];
  const chosen = options.find(item => item.value === space)!.label;
  return (
    <header className="flex h-(--topbar-h) shrink-0 items-center gap-1 border-b border-line bg-surface px-4">
      <ChoiceMenu label="Space" value={space} options={options} onChange={setSpace}>
        <Button aria-label={`Space: ${chosen}`} className="min-w-0 max-w-60 shrink">
          <span className="truncate">{chosen}</span>
          <ChevronDown size={16} className="shrink-0 text-muted" />
        </Button>
      </ChoiceMenu>
      <span className="flex-1" />
      {canAdd && (
        <Button look="main" className="mr-1 max-md:hidden" onClick={() => add()}>
          <Plus size={16} />
          Add
        </Button>
      )}
      <Button look="quiet" icon onClick={toggleAmounts} aria-label="Hide amounts" aria-pressed={amountsHidden}>
        {amountsHidden ? <EyeOff size={19} /> : <Eye size={19} />}
      </Button>
      <NavLink
        to="/notifications"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className={ICON_LINK}
      >
        <Bell size={19} aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] leading-4 font-semibold text-on-accent"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </NavLink>
      <NavLink to="/settings" aria-label="Settings" className={`${ICON_LINK} max-md:hidden`}>
        <Settings size={19} aria-hidden="true" />
      </NavLink>
      <ProfileMenu />
    </header>
  );
}
