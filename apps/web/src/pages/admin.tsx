import { Columns, Split } from '@/ui/page';
import type { OpenLink, Person, ServerRole } from '@richebutler/contract';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import {
  useCancelLink,
  useCreateLogin,
  useCurrentUser,
  useFeatures,
  useInvite,
  useOpenLinks,
  usePeople,
  useResetLink,
  useServerInfo,
  useServerStatus,
  useSetBlocked,
  useSetFeature,
  useSetServerRole,
  useTestEmail,
} from '@/data/api';
import { formatTime } from '@/lib/date';
import { BackupsSection } from '@/pages/backups-section';
import { NotFoundPage } from '@/pages/not-found';
import { ReaderSection, ScannerSection } from '@/pages/reader-section';
import { SharedLink } from '@/pages/shared-link';
import { Button } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';
import { rich, t } from '@/lib/i18n';

interface AdminLayoutProps {
  title: string;
  about: string;
  children: ReactNode;
}

function AdminLayout({ title, about, children }: AdminLayoutProps) {
  const { role } = useCurrentUser();
  // The server refuses non-admins anyway. This only avoids showing them an empty page.
  if (role !== 'admin') return <NotFoundPage />;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{title}</h1>
        <p className="text-muted">{about}</p>
      </div>
      {children}
    </div>
  );
}

/** Older notifications and bookmarks still name a tab of the page this once was. */
const OLD_TABS: Record<string, string> = { features: '/admin/features', server: '/admin/backups' };

export function UsersPage() {
  const [params] = useSearchParams();
  const moved = OLD_TABS[params.get('tab') ?? ''];
  if (moved) return <Navigate to={moved} replace />;
  return (
    <AdminLayout
      title={t('User management')}
      about={t('Who can sign in to this server. You never see their money here.')}
    >
      <Split
        side={
          <>
            <InviteSection />
            <LinksSection />
          </>
        }
      >
        <PeopleSection />
      </Split>
    </AdminLayout>
  );
}

export function FeaturesPage() {
  return (
    <AdminLayout title={t('Features')} about={t('What everyone on this server gets to see.')}>
      <FeaturesSection />
    </AdminLayout>
  );
}

export function BackupsPage() {
  return (
    <AdminLayout title={t('Backups')} about={t('Everything on this server, saved once a day and encrypted.')}>
      <BackupsSection />
    </AdminLayout>
  );
}

export function ReadingPage() {
  return (
    <AdminLayout title={t('Reading files')} about={t('What helps to read scans, photos and statements.')}>
      <Columns>
        <ScannerSection />
        <ReaderSection />
      </Columns>
    </AdminLayout>
  );
}

export function StatusPage() {
  return (
    <AdminLayout
      title={t('Email and status')}
      about={t('Whether this server can send email, and what it does by itself.')}
    >
      <ServerSection />
    </AdminLayout>
  );
}

function ErrorRow({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div className="px-4 py-3">
      <Problem error={error} />
    </div>
  );
}

function InviteSection() {
  const create = useCreateLogin();
  const invite = useInvite();
  const { data: status } = useServerStatus();
  const form = useRef<HTMLFormElement>(null);
  const [made, setMade] = useState<{ name: string; email: string }>();
  /** Needs only the email. The person types their own name when they join. */
  const sendByEmail = () => {
    const input = form.current!.querySelector<HTMLInputElement>('[name="email"]')!;
    if (input.reportValidity()) invite.mutate({ email: input.value.trim() });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const person = { name: String(data.get('name')), email: String(data.get('email')) };
    create.mutate(person, {
      onSuccess: () => {
        setMade(person);
        form.reset();
      },
    });
  };
  return (
    <Section title={t('Add someone')}>
      <form ref={form} onSubmit={submit} className="flex flex-col gap-3 px-4 py-4">
        <p className="text-muted">
          {t('They get their own login and a private space that you cannot open. Nobody can sign up on their own.')}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Field label={t('Name')} name="name" required maxLength={80} autoComplete="off" />
          <Field label={t('Email')} name="email" type="email" required maxLength={200} autoComplete="off" />
        </div>
        <Problem error={create.error ?? invite.error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" look="main" disabled={create.isPending}>
            {t('Create login')}
          </Button>
          {status?.emailReady && (
            <Button disabled={invite.isPending} onClick={sendByEmail}>
              {t('Email an invite')}
            </Button>
          )}
          <Button disabled={invite.isPending} onClick={() => invite.mutate({})}>
            {t('Send a link instead')}
          </Button>
        </div>
        {create.data && made && (
          <CopyField
            label={t('First password for {name}', { name: made.name })}
            value={create.data.password}
            hint={t(
              'Shown only once. Give it to them with the email {email}. They have to choose their own when they sign in.',
              { email: made.email }
            )}
          />
        )}
        <SharedLink link={invite.data} />
      </form>
    </Section>
  );
}

function PeopleSection() {
  const { data, error } = usePeople();
  return (
    <Section title={t('People')}>
      <ErrorRow error={error} />
      {data?.map(person => (
        <PersonRow key={person.id} person={person} />
      ))}
    </Section>
  );
}

function PersonRow({ person }: { person: Person }) {
  const me = useCurrentUser();
  const setRole = useSetServerRole();
  const setBlocked = useSetBlocked();
  const reset = useResetLink();
  const { data: status } = useServerStatus();
  const byEmail = status?.emailReady && !person.blocked;
  const isMe = person.id === me.id;
  const busy = setRole.isPending || setBlocked.isPending || reset.isPending;

  const changeRole = (role: ServerRole) => {
    const question =
      role === 'admin'
        ? t('Make {name} an admin? They can manage people, features and backups, but not see anyone’s money.', {
            name: person.name,
          })
        : isMe
          ? t('Give up your admin rights? Another admin has to give them back.')
          : t('Remove {name} as admin?', { name: person.name });
    if (window.confirm(question)) setRole.mutate({ id: person.id, role });
  };
  const changeBlocked = () => {
    const question = t('Block {name}? They are logged out now and cannot sign in. Their data stays.', {
      name: person.name,
    });
    if (person.blocked || window.confirm(question)) setBlocked.mutate({ id: person.id, blocked: !person.blocked });
  };

  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-44 flex-1">
          <p className="font-semibold">
            {person.name}
            {isMe && t(' (you)')}
            {person.blocked && <span className="ml-2 font-medium text-loss">{t('Blocked')}</span>}
            {person.twoFactor && <span className="ml-2 text-muted">{t('Two-factor on')}</span>}
          </p>
          <p className="text-small break-all text-muted">{person.email}</p>
        </div>
        <select
          aria-label={t('Server role of {name}', { name: person.name })}
          value={person.role}
          disabled={busy}
          onChange={event => changeRole(event.target.value as ServerRole)}
          className="h-(--control-h) rounded-control border border-field-line bg-surface px-2 max-md:text-base"
        >
          <option value="member">{t('Member')}</option>
          <option value="admin">{t('Admin')}</option>
        </select>
        {!isMe && (
          <>
            <Button
              disabled={busy}
              onClick={() => reset.mutate(person.email)}
              aria-label={
                byEmail
                  ? t('Email a password reset link to {name}', { name: person.name })
                  : t('Create password reset link for {name}', { name: person.name })
              }
            >
              {byEmail ? t('Email reset link') : t('Reset link')}
            </Button>
            <Button
              disabled={busy}
              onClick={changeBlocked}
              aria-label={`${person.blocked ? t('Unblock') : t('Block')} ${person.name}`}
            >
              {person.blocked ? t('Unblock') : t('Block')}
            </Button>
          </>
        )}
      </div>
      <Problem error={setRole.error ?? setBlocked.error ?? reset.error} />
      {reset.data && (
        <div className="mt-3">
          <SharedLink link={reset.data} />
        </div>
      )}
    </div>
  );
}

function LinksSection() {
  const { data, error } = useOpenLinks();
  const cancel = useCancelLink();
  if (!error && !data?.length) return null;
  const nameOf = (link: OpenLink) =>
    link.kind === 'invite' ? t('Invite') : t('Password reset for {forName}', { forName: link.forName ?? t('someone') });
  return (
    <Section title={t('Links not used yet')}>
      <ErrorRow error={error ?? cancel.error} />
      {data?.map(link => (
        <div key={link.id} className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{nameOf(link)}</p>
            <p className="text-small text-muted">
              {rich('Made by {createdBy}, works until {expiresAt}', {
                createdBy: link.createdBy ?? t('the command line'),
                expiresAt: formatTime(link.expiresAt),
              })}
            </p>
          </div>
          <Button
            small
            disabled={cancel.isPending}
            onClick={() => cancel.mutate(link.id)}
            aria-label={t('Cancel: {link}', { link: nameOf(link) })}
          >
            {t('Cancel link')}
          </Button>
        </div>
      ))}
    </Section>
  );
}

function FeaturesSection() {
  const { data, error } = useFeatures();
  const setFeature = useSetFeature();
  const row = (feature: NonNullable<typeof data>[number]) => (
    <SwitchRow
      key={feature.key}
      label={t(feature.label)}
      description={
        <>
          {t(feature.description)}
          {feature.isFixed && (
            <span className="block font-medium text-ink">
              {t('Decided by {name} in the settings of this server.', { name: `FEATURE_${feature.key.toUpperCase()}` })}
            </span>
          )}
        </>
      }
      checked={feature.enabled}
      disabled={setFeature.isPending || feature.isFixed}
      onChange={enabled => setFeature.mutate({ key: feature.key, enabled })}
    />
  );
  return (
    <>
      <Section title={t('Ready to use')} columns>
        <ErrorRow error={error ?? setFeature.error} />
        {data?.filter(feature => feature.built).map(row)}
      </Section>
      <Section title={t('Not built yet')}>
        <p className="px-4 py-3 text-muted">
          {t('Turning one on only shows its place in the app, with a note that it is coming.')}
        </p>
        {data?.filter(feature => !feature.built).map(row)}
      </Section>
    </>
  );
}

function ServerSection() {
  const { data, error } = useServerInfo();
  const { email } = useCurrentUser();
  const test = useTestEmail();
  return (
    <Columns>
      <Section title={t('Email')}>
        <ErrorRow error={error} />
        {data && (
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <p className="text-muted">
              {data.emailReady
                ? t('Email is set up. It is used to warn admins when backups stop working.')
                : t(
                    'Email is not set up. Add SMTP_URL and SMTP_FROM to the server settings to get backup warnings by email.'
                  )}
            </p>
            {data.emailReady && (
              <Button disabled={test.isPending} onClick={() => test.mutate()}>
                {rich('Send a test to {email}', { email })}
              </Button>
            )}
            <Problem error={test.error} />
            {test.isSuccess && <p role="status">{t('Sent. If it does not arrive, look in spam.')}</p>}
          </div>
        )}
      </Section>
      <Section title={t('Background work')}>
        {data?.jobs.map(job => (
          <div key={job.name} className="px-4 py-2">
            <p className="font-semibold">
              {t(job.label)}
              {job.problem && <span className="ml-2 font-medium text-loss">{t('Problem')}</span>}
            </p>
            <p className="text-small text-muted">
              {job.problem && `${t(job.problem)} `}
              {rich('Runs {every}. {word}', {
                every: t(job.every),
                word: job.lastRunAt
                  ? t('Last run {lastRunAt}.', { lastRunAt: formatTime(job.lastRunAt) })
                  : t('Has not run yet.'),
              })}
            </p>
          </div>
        ))}
        {data && (
          <p className="px-4 py-3 text-muted">
            {rich('Version {version}, Postgres {databaseVersion}', {
              version: data.version,
              databaseVersion: data.databaseVersion,
            })}
          </p>
        )}
      </Section>
    </Columns>
  );
}
