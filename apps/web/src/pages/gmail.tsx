import type { GmailConnection } from '@richebutler/contract';
import { ExternalLink, Mail, RefreshCw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useFinishGmail, useGmail, useRemoveGmail, useStartGmail, useSyncGmail } from '@/data/api';
import { formatTime } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { NotFoundPage } from '@/pages/not-found';
import { Button, LINK_BUTTON } from '@/ui/button';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';
import { Skeleton } from '@/ui/skeleton';

const LINK = 'font-semibold text-accent underline underline-offset-4';

/** Someone's own Gmail, from which payments and investment statements are read. */
export function GmailPage() {
  const { features } = useCurrentUser();
  const { data, error } = useGmail();
  if (!features.gmail) return <NotFoundPage />;
  const connection = data?.connection;
  const isConnected = connection?.email && connection.problem !== 'ended';
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="flex min-h-(--control-h) items-center text-title font-bold">{t('Bank mail')}</h1>
      <Split
        side={
          <>
            <p className="max-w-prose text-muted">
              {t(
                'Your bank sends an email for each payment. This server looks for them in your Gmail every 15 minutes and writes the payments down. It may only read, asks for nothing but mail of banks and investment statements, and keeps the payment but not the mail.'
              )}
            </p>
            <p className="max-w-prose text-muted">
              {t(
                'A payment that also came as a text message, or that you typed yourself, is added only once. Mail with an unconfirmed sender, a second mail that looks the same, and unusually large payments wait for your approval.'
              )}
            </p>
            <p className="text-muted">
              {rich('What waits for you is under {link}', {
                link: (
                  <Link to="/review" className={LINK}>
                    {t('To check')}
                  </Link>
                ),
              })}
            </p>
          </>
        }
      >
        <Problem error={error} />
        {!data && !error && <Skeleton count={2} />}
        {data && (isConnected ? <Connected connection={connection!} /> : <Connect connection={connection ?? null} />)}
      </Split>
    </div>
  );
}

function Connected({ connection }: { connection: GmailConnection }) {
  const sync = useSyncGmail();
  const remove = useRemoveGmail();
  const ask = () => {
    if (window.confirm(t('Disconnect Gmail? Payments that were read stay.'))) remove.mutate(undefined);
  };
  return (
    <Section title={t('Connected')}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Mail size={18} aria-hidden="true" className="shrink-0 text-muted" />
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-semibold break-words">{connection.email}</p>
          <p className="text-small text-muted">
            {connection.lastSyncAt
              ? t('Last looked {time}', { time: formatTime(connection.lastSyncAt) })
              : t('New mail is read from now on.')}
          </p>
          {connection.problem === 'unreachable' && (
            <p className="text-small text-due">
              {t('Gmail did not answer the last time. It is tried again by itself.')}
            </p>
          )}
        </div>
        <Button small disabled={sync.isPending} onClick={() => sync.mutate(undefined)}>
          <RefreshCw size={14} aria-hidden="true" />
          {sync.isPending ? t('Looking…') : t('Look now')}
        </Button>
        <Button small disabled={remove.isPending} onClick={ask}>
          {t('Disconnect')}
        </Button>
      </div>
      <Problem error={sync.error ?? remove.error} />
    </Section>
  );
}

const GUIDE = 'https://hemant-agrawal.github.io/RicheButler/docs/money/bank-mail/';

function Connect({ connection }: { connection: GmailConnection | null }) {
  const start = useStartGmail();
  const finish = useFinishGmail();
  const [url, setUrl] = useState<string>();
  const begin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = { clientId: String(data.get('client')), clientSecret: String(data.get('secret')) };
    start.mutate(body, { onSuccess: answer => setUrl(answer.url) });
  };
  const end = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    finish.mutate(String(new FormData(event.currentTarget).get('address')));
  };
  return (
    <>
      {connection?.problem === 'ended' && (
        <p role="alert" className="rounded-card border border-line bg-surface px-4 py-3 text-due">
          {t('Google ended the access, so no new payments are read. Connect again below.')}
        </p>
      )}
      {!url && (
        <Section title={t('Connect Gmail')}>
          <form onSubmit={begin} className="flex max-w-104 flex-col gap-4 px-4 py-4">
            <p className="text-muted">
              {rich(
                'Google asks you to make a client of your own first. It is free and takes about ten minutes. {link}',
                {
                  link: (
                    <a href={GUIDE} target="_blank" rel="noreferrer" className={LINK}>
                      {t('Show me each step')}
                    </a>
                  ),
                }
              )}
            </p>
            <Field
              label={t('Client ID')}
              name="client"
              required
              autoComplete="off"
              placeholder="….apps.googleusercontent.com"
            />
            <Field
              label={t('Client secret')}
              name="secret"
              type="password"
              required
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              hint={t('Kept encrypted on this server.')}
            />
            <Problem error={start.error} />
            <FormButtons label={t('Continue')} busy={start.isPending} />
          </form>
        </Section>
      )}
      {url && (
        <Section title={t('Agree at Google')}>
          <form onSubmit={end} className="flex max-w-104 flex-col gap-4 px-4 py-4">
            <ol className="list-decimal space-y-2 pl-5">
              <li>{t('Open Google, choose your account and allow reading your mail.')}</li>
              <li>{t('Your browser then says that a page cannot be reached. That is expected.')}</li>
              <li>{t('Copy the whole address of that page, and paste it here.')}</li>
            </ol>
            <a href={url} target="_blank" rel="noreferrer" className={`${LINK_BUTTON} self-start`}>
              <ExternalLink size={16} aria-hidden="true" />
              {t('Open Google')}
            </a>
            <Field
              label={t('Address of that page')}
              name="address"
              required
              autoComplete="off"
              placeholder="http://127.0.0.1:47227/?state=…"
            />
            <Problem error={finish.error} />
            <FormButtons label={t('Connect')} busy={finish.isPending} onCancel={() => setUrl(undefined)} />
          </form>
        </Section>
      )}
    </>
  );
}
