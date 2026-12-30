import { Info, LogOut, Settings, UserRound, Users } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { logOut, useCurrentUser } from '@/data/api';
import { Avatar } from '@/ui/avatar';
import { t } from '@/lib/i18n';

const ITEM =
  'flex min-h-(--control-h) w-full items-center gap-3 rounded-control px-2.5 outline-none data-highlighted:bg-hover';

/** Who is signed in, and what belongs to them. */
export function ProfileMenu() {
  const me = useCurrentUser();
  const navigate = useNavigate();
  const item = (icon: ReactNode, label: string, onSelect: () => void) => (
    <DropdownMenu.Item className={ITEM} onSelect={onSelect}>
      {icon}
      {label}
    </DropdownMenu.Item>
  );
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t('Your profile, {name}', { name: me.name })}
        className="ml-1 flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-hover md:pr-3"
      >
        <Avatar name={me.name} />
        <span className="max-w-32 truncate font-semibold max-md:hidden">{me.name}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="float-enter z-50 max-h-(--radix-dropdown-menu-content-available-height) w-72 overflow-y-auto rounded-card border border-line bg-surface p-1.5 shadow-float"
        >
          <div className="flex items-center gap-3 px-2.5 py-3">
            <Avatar name={me.name} size="large" />
            <div className="min-w-0">
              <p className="truncate text-section font-semibold">{me.name}</p>
              <p className="truncate text-small text-muted">{me.email}</p>
              <p className="text-small text-muted">{me.role === 'admin' ? t('Server admin') : t('Member')}</p>
            </div>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {item(<UserRound size={18} aria-hidden="true" />, t('Profile'), () => void navigate('/settings/profile'))}
          {item(<Users size={18} aria-hidden="true" />, t('Family and friends'), () => void navigate('/people'))}
          {item(<Settings size={18} aria-hidden="true" />, t('Settings'), () => void navigate('/settings'))}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item className={ITEM} onSelect={() => void navigate('/settings/about')}>
            <Info size={18} aria-hidden="true" />
            <span className="flex-1">{t('About')}</span>
            <span className="text-small text-muted">{me.version}</span>
          </DropdownMenu.Item>
          {item(<LogOut size={18} aria-hidden="true" />, t('Log out'), () => void logOut())}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
