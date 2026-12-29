import type { OpenLink, Person, ServerRole } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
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
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';

const TABS = [
  { value: 'people', label: 'People', about: 'Who can sign in to this server. You never see their money here.' },
  { value: 'features', label: 'Features', about: 'What everyone on this server gets to see.' },
  { value: 'server', label: 'Server', about: 'Backups, reading files, email and background work.' },
] as const;

export function AdminPage() {
  const { role } = useCurrentUser();
  const [params, setParams] = useSearchParams();
  // The server refuses non-admins anyway. This only avoids showing them an empty page.
  if (role !== 'admin') return <NotFoundPage />;
  const tab = TABS.find(item => item.value === params.get('tab')) ?? TABS[0];
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <h1 className="text-title font-bold">Server admin</h1>
      <PillTabs label="Part" value={tab.value} options={[...TABS]} onChange={next => setParams({ tab: next })} />
      <p className="text-muted">{tab.about}</p>
      {tab.value === 'people' && (
        <>
          <InviteSection />
          <PeopleSection />
          <LinksSection />
        </>
      )}
      {tab.value === 'features' && <FeaturesSection />}
      {tab.value === 'server' && (
        <>
          <BackupsSection />
          <ScannerSection />
          <ReaderSection />
          <ServerSection />
        </>
      )}
    </div>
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
  const [made, setMade] = useState<{ name: string; email: string }>();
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
    <Section title="Add someone">
      <form onSubmit={submit} className="flex flex-col gap-3 px-4 py-4">
        <p className="text-muted">
          They get their own login and a private space that you cannot open. Nobody can sign up on their own.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" name="name" required maxLength={80} autoComplete="off" />
          <Field label="Email" name="email" type="email" required maxLength={200} autoComplete="off" />
        </div>
        <Problem error={create.error ?? invite.error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" look="main" disabled={create.isPending}>
            Create login
          </Button>
          <Button disabled={invite.isPending} onClick={() => invite.mutate(undefined)}>
            Send a link instead
          </Button>
        </div>
        {create.data && made && (
          <CopyField
            label={`First password for ${made.name}`}
            value={create.data.password}
            hint={`Shown only once. Give it to them with the email ${made.email}. They have to choose their own when they sign in.`}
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
    <Section title="People">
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
  const isMe = person.id === me.id;
  const busy = setRole.isPending || setBlocked.isPending || reset.isPending;

  const changeRole = (role: ServerRole) => {
    const question =
      role === 'admin'
        ? `Make ${person.name} an admin? They can manage people, features and backups, but not see anyone’s money.`
        : isMe
          ? 'Give up your admin rights? Another admin has to give them back.'
          : `Remove ${person.name} as admin?`;
    if (window.confirm(question)) setRole.mutate({ id: person.id, role });
  };
  const changeBlocked = () => {
    const question = `Block ${person.name}? They are logged out now and cannot sign in. Their data stays.`;
    if (person.blocked || window.confirm(question)) setBlocked.mutate({ id: person.id, blocked: !person.blocked });
  };

  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-44 flex-1">
          <p className="font-semibold">
            {person.name}
            {isMe && ' (you)'}
            {person.blocked && <span className="ml-2 font-medium text-loss">Blocked</span>}
            {person.twoFactor && <span className="ml-2 text-muted">Two-factor on</span>}
          </p>
          <p className="text-small break-all text-muted">{person.email}</p>
        </div>
        <select
          aria-label={`Server role of ${person.name}`}
          value={person.role}
          disabled={busy}
          onChange={event => changeRole(event.target.value as ServerRole)}
          className="h-(--control-h) rounded-control border border-field-line bg-surface px-2 max-md:text-base"
        >
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>
        {!isMe && (
          <>
            <Button
              disabled={busy}
              onClick={() => reset.mutate(person.email)}
              aria-label={`Create password reset link for ${person.name}`}
            >
              Reset link
            </Button>
            <Button
              disabled={busy}
              onClick={changeBlocked}
              aria-label={`${person.blocked ? 'Unblock' : 'Block'} ${person.name}`}
            >
              {person.blocked ? 'Unblock' : 'Block'}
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
    link.kind === 'invite' ? 'Invite' : `Password reset for ${link.forName ?? 'someone'}`;
  return (
    <Section title="Links not used yet">
      <ErrorRow error={error ?? cancel.error} />
      {data?.map(link => (
        <div key={link.id} className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{nameOf(link)}</p>
            <p className="text-small text-muted">
              Made by {link.createdBy ?? 'the command line'}, works until {formatTime(link.expiresAt)}
            </p>
          </div>
          <Button
            small
            disabled={cancel.isPending}
            onClick={() => cancel.mutate(link.id)}
            aria-label={`Cancel: ${nameOf(link)}`}
          >
            Cancel link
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
      label={feature.label}
      description={feature.description}
      checked={feature.enabled}
      disabled={setFeature.isPending}
      onChange={enabled => setFeature.mutate({ key: feature.key, enabled })}
    />
  );
  return (
    <>
      <Section title="Ready to use">
        <ErrorRow error={error ?? setFeature.error} />
        {data?.filter(feature => feature.built).map(row)}
      </Section>
      <Section title="Not built yet">
        <p className="px-4 py-3 text-muted">
          Turning one on only shows its place in the app, with a note that it is coming.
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
    <>
      <Section title="Email">
        <ErrorRow error={error} />
        {data && (
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <p className="text-muted">
              {data.emailReady
                ? 'Email is set up. It is used to warn admins when backups stop working.'
                : 'Email is not set up. Add SMTP_URL and SMTP_FROM to the server settings to get backup warnings by email.'}
            </p>
            {data.emailReady && (
              <Button disabled={test.isPending} onClick={() => test.mutate()}>
                Send a test to {email}
              </Button>
            )}
            <Problem error={test.error} />
            {test.isSuccess && <p role="status">Sent. If it does not arrive, look in spam.</p>}
          </div>
        )}
      </Section>
      <Section title="Background work">
        {data?.jobs.map(job => (
          <div key={job.name} className="px-4 py-2">
            <p className="font-semibold">
              {job.label}
              {job.problem && <span className="ml-2 font-medium text-loss">Problem</span>}
            </p>
            <p className="text-small text-muted">
              {job.problem && `${job.problem} `}
              Runs {job.every}. {job.lastRunAt ? `Last run ${formatTime(job.lastRunAt)}.` : 'Has not run yet.'}
            </p>
          </div>
        ))}
        {data && (
          <p className="px-4 py-3 text-muted">
            Version {data.version}, Postgres {data.databaseVersion}
          </p>
        )}
      </Section>
    </>
  );
}
