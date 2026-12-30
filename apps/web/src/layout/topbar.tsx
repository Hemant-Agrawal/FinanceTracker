import { Eye, EyeOff, PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { APP_NAME } from '@/config';
import { useCurrentUser } from '@/data/api';
import { useAdd } from '@/layout/add';
import { Logo } from '@/layout/logo';
import { NotificationBell } from '@/layout/notification-bell';
import { useMenuFolded } from '@/layout/sidebar';
import { ProfileMenu } from '@/layout/profile-menu';
import { PHONE, TABLET, useMedia } from '@/lib/media';
import { usePreferences } from '@/lib/preferences';
import { Button } from '@/ui/button';
import { t } from '@/lib/i18n';

const ICON_LINK =
  'relative inline-flex size-(--control-h) shrink-0 items-center justify-center rounded-control transition-colors hover:bg-hover data-[state=open]:bg-accent-soft data-[state=open]:text-accent';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { amountsHidden, toggleAmounts, toggleMenu } = usePreferences();
  const isPhone = useMedia(PHONE);
  const isTablet = useMedia(TABLET);
  const folded = useMenuFolded();
  const { spaces } = useCurrentUser();
  const add = useAdd();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  return (
    <header className="flex h-(--topbar-h) shrink-0 items-center gap-1 border-b border-line bg-surface px-4">
      {isPhone ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={t('Open menu')}
          onClick={onMenu}
          className="-ml-1.5 flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-hover"
        >
          <img src="/icon.svg" alt="" className="size-8" />
        </button>
      ) : (
        <>
          <Link to="/" aria-label={t('{APP_NAME}, home', { APP_NAME })} className="min-w-0 rounded-control">
            <Logo />
          </Link>
          {!isTablet && (
            <Button
              look="quiet"
              icon
              className="ml-2"
              onClick={toggleMenu}
              aria-label={folded ? t('Open menu') : t('Fold menu')}
              aria-expanded={!folded}
            >
              {folded ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </Button>
          )}
        </>
      )}
      <span className="flex-1" />
      {canAdd && (
        <Button look="main" className="mr-1 max-md:hidden" onClick={() => add()}>
          <Plus size={16} />
          {t('Add')}
        </Button>
      )}
      <Button look="quiet" icon onClick={toggleAmounts} aria-label={t('Hide amounts')} aria-pressed={amountsHidden}>
        {amountsHidden ? <EyeOff size={19} /> : <Eye size={19} />}
      </Button>
      <NotificationBell className={ICON_LINK} />
      <ProfileMenu />
    </header>
  );
}
