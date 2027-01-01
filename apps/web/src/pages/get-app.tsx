import { Download, ExternalLink, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { ANDROID_APP, ANDROID_NEWS, GUIDE } from '@/config';
import { t } from '@/lib/i18n';
import { isInstalled, useInstall } from '@/lib/install';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Column, Columns } from '@/ui/page';
import { Section } from '@/ui/section';

/** How RicheButler gets onto a phone. The app has its own version, so it is never the one of this server. */
export function GetAppPage() {
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Get the app')}</h1>
      <Columns>
        <AndroidSection />
        <Column>
          <Section title={t('iPhone and iPad')}>
            <p className="px-4 py-3">
              {t('The app is not in the App Store yet. Until then, add this website to your home screen:')}
            </p>
            <Steps>
              <li>{t('Open this page in Safari.')}</li>
              <li>{t('Open the share menu and choose “Add to Home Screen”.')}</li>
            </Steps>
          </Section>
          {!isInstalled && <WebsiteSection />}
        </Column>
      </Columns>
    </div>
  );
}

const Steps = ({ children }: { children: ReactNode }) => (
  <ol className="list-decimal space-y-2 py-3 pr-4 pl-9">{children}</ol>
);

function AndroidSection() {
  return (
    <Section title={t('Android')}>
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <p>
          {t(
            'Shows your home page, accounts and transactions, and adds new ones. Everything else is in the browser. The app only talks to your server.'
          )}
        </p>
        <a href={ANDROID_APP} className={LINK_BUTTON}>
          <Download size={16} aria-hidden="true" />
          {t('Download for Android')}
        </a>
      </div>
      <Steps>
        <li>
          {t('Open this page on your phone and download the app. It comes from GitHub, not from the Play Store.')}
        </li>
        <li>{t('Open the file. If your phone asks, allow your browser to install apps.')}</li>
        <li>{t('Open RicheButler and type the address of your server.')}</li>
      </Steps>
      <div className="px-4 py-3">
        <CopyField
          label={t('Address of your server')}
          value={window.location.origin}
          hint={t('Your phone has to reach this address, also away from home.')}
        />
      </div>
      <p className="px-4 py-3 text-muted">
        {t('For a newer version, download it here again and install it over the old one. You stay logged in.')}
      </p>
      <OutsideLink to={ANDROID_NEWS} label={t('Newest version and what is new in it')} />
      <OutsideLink to={`${GUIDE}/phone/get-the-app/`} label={t('Help with installing')} />
    </Section>
  );
}

const OutsideLink = ({ to, label }: { to: string; label: string }) => (
  <a
    href={to}
    target="_blank"
    rel="noreferrer"
    className="flex items-center justify-between gap-3 px-4 py-3 font-semibold hover:bg-hover focus-visible:-outline-offset-2"
  >
    {label}
    <ExternalLink size={14} aria-label={t('Open in a new tab')} className="shrink-0 text-muted" />
  </a>
);

/** One tap where the browser allows it, and the way through its menu everywhere else. */
function WebsiteSection() {
  const install = useInstall();
  return (
    <Section title={t('This website as an app')}>
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <p>{t('Has everything, on phones and computers. Opens from its own icon, without the bars of the browser.')}</p>
        {install ? (
          <Button onClick={() => void install()}>
            <Smartphone size={16} aria-hidden="true" />
            {t('Install')}
          </Button>
        ) : (
          <p className="text-muted">{t('On Android, open the menu of Chrome and choose “Install app”.')}</p>
        )}
      </div>
    </Section>
  );
}
