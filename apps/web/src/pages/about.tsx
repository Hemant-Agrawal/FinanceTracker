import { BookOpen, Bug, Code, ExternalLink, RefreshCw, Scale, Sparkles, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { APP_NAME, GUIDE, SOURCE } from '@/config';
import { useCheckUpdates, useCurrentUser, useUpdates } from '@/data/api';
import { formatTime } from '@/lib/date';
import { t } from '@/lib/i18n';
import { UpdateNotice } from '@/layout/update-notice';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Column, Columns } from '@/ui/page';
import { Section } from '@/ui/section';

/** Which version runs, and where to read more. Everyone sees it, and admins also see how the server is. */
export function AboutPage() {
  const { version, role } = useCurrentUser();
  const isAdmin = role === 'admin';
  const links: { icon: LucideIcon; label: string; about: string; to: string }[] = [
    {
      icon: Sparkles,
      label: t('What is new'),
      about: t('What changed in version {version}', { version }),
      to: `${SOURCE}/releases/tag/v${version}`,
    },
    { icon: BookOpen, label: t('Guide'), about: t('How everything works, step by step'), to: `${GUIDE}/` },
    {
      icon: Bug,
      label: t('Report a problem'),
      about: t('On GitHub, where everyone can read it'),
      to: `${SOURCE}/issues`,
    },
    { icon: Code, label: t('Source code'), about: t('Read it, or change it for yourself'), to: SOURCE },
    {
      icon: Scale,
      label: t('Licence'),
      about: t('Free software under the {name}', { name: 'GNU AGPL 3.0' }),
      to: `${SOURCE}/blob/v${version}/LICENSE`,
    },
  ];
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('About')}</h1>
      <Columns>
        <Column>
          <section
            aria-label={APP_NAME}
            className="flex items-center gap-4 rounded-card border border-line bg-surface p-5"
          >
            <img src="/icon.svg" alt="" className="size-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-title font-bold">{APP_NAME}</p>
              <p className="text-muted">{t('Version {version}', { version })}</p>
            </div>
          </section>
          {isAdmin && <ServerFacts />}
        </Column>
        <Section title={t('More about it')}>
          {links.map(({ icon: Icon, label, about, to }) => (
            <a
              key={label}
              href={to}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-4 py-3 hover:bg-hover focus-visible:-outline-offset-2"
            >
              <Icon size={18} aria-hidden="true" className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block text-small text-muted">{about}</span>
              </span>
              <ExternalLink size={14} aria-label={t('Open in a new tab')} className="shrink-0 text-muted" />
            </a>
          ))}
        </Section>
      </Columns>
    </div>
  );
}

function ServerFacts() {
  const { features } = useCurrentUser();
  const updates = useUpdates();
  const check = useCheckUpdates();
  const isAsked = useSearchParams()[0].has('changes');
  return (
    <Section title={t('Updates')}>
      <div className="flex flex-col gap-3 p-4">
        {!features.update_check ? (
          <p className="text-muted">{t('Update notice is off, so nobody looks for newer versions.')}</p>
        ) : (
          updates.data &&
          (updates.data.newer.length > 0 ? (
            <UpdateNotice key={String(isAsked)} startsOpen={isAsked} />
          ) : (
            <p>{t('No newer version is known. The server looks once a day.')}</p>
          ))
        )}
        {features.update_check && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button disabled={check.isPending} onClick={() => check.mutate()}>
              <RefreshCw size={16} aria-hidden="true" className={check.isPending ? 'animate-spin' : ''} />
              {check.isPending ? t('Checking…') : t('Check for updates')}
            </Button>
            {updates.data?.checkedAt && (
              <span role="status" className="text-small text-muted">
                {t('Last checked {time}', { time: formatTime(updates.data.checkedAt) })}
              </span>
            )}
          </div>
        )}
        <Problem error={updates.error ?? check.error} />
      </div>
    </Section>
  );
}
