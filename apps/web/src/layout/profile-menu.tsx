import { Check, LogOut, Monitor, Moon, Settings, Sun, Users } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { logOut, useCurrentUser } from '@/data/api';
import { usePreferences, type Theme } from '@/lib/preferences';
import { Avatar } from '@/ui/avatar';
import { changeLanguage, language, LANGUAGES, type Language, t } from '@/lib/i18n';

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: t('Light'), icon: Sun },
  { value: 'dark', label: t('Dark'), icon: Moon },
  { value: 'device', label: t('Same as device'), icon: Monitor },
];

const ITEM =
  'flex min-h-(--control-h) w-full items-center gap-3 rounded-control px-2.5 outline-none data-highlighted:bg-hover';

/** Who is signed in, and what belongs to them. */
export function ProfileMenu() {
  const me = useCurrentUser();
  const { theme, setTheme } = usePreferences();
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
          {item(<Users size={18} aria-hidden="true" />, t('Family and friends'), () => void navigate('/people'))}
          {item(<Settings size={18} aria-hidden="true" />, t('Settings'), () => void navigate('/settings'))}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Label className="px-2.5 pt-1 text-small text-muted">{t('Theme')}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={next => setTheme(next as Theme)}>
            {THEMES.map(({ value, label, icon: Icon }) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                className={ITEM}
                // Stays open, so the themes can be compared.
                onSelect={event => event.preventDefault()}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="flex-1">{label}</span>
                <DropdownMenu.ItemIndicator>
                  <Check size={16} className="text-accent" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Label className="px-2.5 pt-2 text-small text-muted">{t('Language')}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={language}
            onValueChange={next => changeLanguage(next as Language)}
            className="flex flex-wrap gap-1.5 px-2.5 py-1.5"
          >
            {(Object.entries(LANGUAGES) as [Language, string][]).map(([value, label]) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                lang={value}
                className="flex min-h-(--control-h-small) items-center rounded-full border border-line px-3 text-small font-medium outline-none data-highlighted:bg-hover data-[state=checked]:border-accent data-[state=checked]:bg-accent-soft data-[state=checked]:font-semibold data-[state=checked]:text-accent"
              >
                {label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {item(<LogOut size={18} aria-hidden="true" />, t('Log out'), () => void logOut())}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
