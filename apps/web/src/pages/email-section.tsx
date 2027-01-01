import type { EmailSettings, EmailSetup, EmailTemplate } from '@richebutler/contract';
import { ChevronDown } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  useCurrentUser,
  useEmailSetup,
  useEmailTemplates,
  useRemoveEmail,
  useResetTemplate,
  useServerInfo,
  useSetEmail,
  useSetTemplate,
  useTestEmail,
} from '@/data/api';
import { rich, t } from '@/lib/i18n';
import { Button } from '@/ui/button';
import { MoreOptions } from '@/ui/entry-parts';
import { Field, Problem, SelectField, TextArea } from '@/ui/field';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';
import { Skeleton } from '@/ui/skeleton';

type Security = EmailSettings['security'];
const USUAL_PORTS: Record<Security, number> = { starttls: 587, tls: 465, none: 25 };

/** The mail server, set up here and not in files on the server. */
export function EmailSection() {
  const { data, error } = useEmailSetup();
  const { email } = useCurrentUser();
  const [isSaved, setSaved] = useState(false);
  return (
    <Section title={t('Email')}>
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <Skeleton inset count={2} />}
      {/* Starts again when something else was saved, and never while someone is typing. */}
      {data && <EmailForm key={JSON.stringify(data)} setup={data} onSaved={setSaved} />}
      {isSaved && data?.settings?.isOn && (
        <p role="status" className="px-4 py-3">
          {t('Saved. A test went to {email}. If it does not arrive, look in spam.', { email })}
        </p>
      )}
      <TestRow />
    </Section>
  );
}

function TestRow() {
  const { data } = useServerInfo();
  const { email } = useCurrentUser();
  const test = useTestEmail();
  if (!data?.emailReady) return null;
  return (
    <div className="flex flex-col items-start gap-3 px-4 py-3">
      <Button disabled={test.isPending} onClick={() => test.mutate()}>
        {rich('Send a test to {email}', { email })}
      </Button>
      <Problem error={test.error} />
      {test.isSuccess && <p role="status">{t('Sent. If it does not arrive, look in spam.')}</p>}
    </div>
  );
}

function EmailForm({ setup, onSaved }: { setup: EmailSetup; onSaved: (isSaved: boolean) => void }) {
  const save = useSetEmail();
  const remove = useRemoveEmail();
  const { settings: saved, source, fixedAddress } = setup;
  const start: EmailSettings = {
    isOn: saved?.isOn ?? true,
    host: saved?.host ?? '',
    port: saved?.port ?? USUAL_PORTS.starttls,
    security: saved?.security ?? 'starttls',
    ignoreCertificate: saved?.ignoreCertificate ?? false,
    user: saved?.user ?? '',
    from: saved?.from ?? '',
    address: saved?.address || window.location.origin,
  };
  const [form, setForm] = useState(start);
  const [password, setPassword] = useState('');
  const change = (changes: Partial<EmailSettings>) => setForm({ ...form, ...changes });
  const busy = save.isPending || remove.isPending;
  // A password is only kept for the server and login it was entered for.
  const keepsPassword =
    saved?.hasPassword &&
    (['host', 'port', 'user', 'security', 'ignoreCertificate'] as const).every(key => saved[key] === form[key]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSaved(false);
    save.mutate(
      { ...form, password: password || undefined },
      {
        onSuccess: () => {
          setPassword('');
          onSaved(true);
        },
      }
    );
  };
  const goBack = () => {
    const question = fixedAddress
      ? t('Forget what was saved here? SMTP_URL on the server counts again, if it is set.')
      : t('Forget what was saved here? This server then sends no email.');
    if (!window.confirm(question)) return;
    onSaved(false);
    remove.mutate(undefined);
  };

  return (
    <form onSubmit={submit} className="divide-y divide-line">
      <SwitchRow
        label={t('Send email')}
        description={t('For invites, forgotten passwords, reminders and warnings.')}
        checked={form.isOn}
        onChange={isOn => change({ isOn })}
      />
      <div className="flex flex-col gap-4 px-4 py-4">
        {source === 'server' && (
          <p className="text-muted">
            {t('Email is set up by SMTP_URL on the server. What you save here takes its place.')}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
          <Field
            label={t('Mail server')}
            value={form.host}
            required
            maxLength={200}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="smtp.example.com"
            onChange={event => change({ host: event.target.value.trim() })}
          />
          <Field
            label={t('Port')}
            type="number"
            min={1}
            max={65535}
            required
            value={form.port || ''}
            onChange={event => change({ port: Number(event.target.value) })}
          />
        </div>
        <SelectField
          label={t('Encryption')}
          value={form.security}
          hint={form.security === 'none' ? t('Only for a mail server in your own network.') : undefined}
          onChange={event => {
            const security = event.target.value as Security;
            const isUsual = form.port === USUAL_PORTS[form.security];
            change({ security, ...(isUsual && { port: USUAL_PORTS[security] }) });
          }}
        >
          <option value="starttls">{t('STARTTLS, usually port 587')}</option>
          <option value="tls">{t('TLS, usually port 465')}</option>
          <option value="none">{t('None')}</option>
        </SelectField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={t('User name')}
            value={form.user}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            hint={t('Often your email address. Leave it empty if the mail server asks for no login.')}
            onChange={event => change({ user: event.target.value.trim() })}
          />
          <Field
            label={t('Password')}
            type="password"
            value={password}
            required={form.isOn && form.user !== '' && !keepsPassword}
            maxLength={500}
            autoComplete="new-password"
            data-1p-ignore
            data-lpignore="true"
            hint={
              keepsPassword
                ? t('Leave it empty to keep the saved password.')
                : t('Gmail and some others need an app password here. It is stored encrypted.')
            }
            onChange={event => setPassword(event.target.value)}
          />
        </div>
        <Field
          label={t('Sender')}
          value={form.from}
          required
          maxLength={200}
          autoComplete="off"
          placeholder={'RicheButler <money@example.com>'}
          onChange={event => change({ from: event.target.value })}
        />
        {fixedAddress ? (
          <p className="text-muted">
            {t('Links in emails lead to {address}, because APP_URL says so.', { address: fixedAddress })}
          </p>
        ) : (
          <Field
            label={t('Address for links in emails')}
            type="url"
            value={form.address}
            required
            maxLength={300}
            autoComplete="off"
            hint={t('Where people open the app. It has to work on their devices too, so localhost does not.')}
            onChange={event => change({ address: event.target.value })}
          />
        )}
        <MoreOptions>
          <div className="-mx-4 -my-3">
            <SwitchRow
              label={t('Accept any certificate')}
              description={t(
                'Only for a mail server in your own network that made its certificate itself. Nobody then checks that it is the right one.'
              )}
              checked={form.ignoreCertificate}
              onChange={ignoreCertificate => change({ ignoreCertificate })}
            />
          </div>
        </MoreOptions>
        <Problem error={save.error ?? remove.error} />
        {save.isPending && form.isOn && <p role="status">{t('Sending a test. This can take half a minute.')}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" look="main" disabled={busy}>
            {form.isOn ? t('Send a test and save') : t('Save')}
          </Button>
          <Button
            disabled={busy}
            onClick={() => {
              setForm(start);
              setPassword('');
              save.reset();
            }}
          >
            {t('Undo changes')}
          </Button>
          {source === 'app' && (
            <Button disabled={busy} onClick={goBack}>
              {t('Reset to default')}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

const ABOUT: Record<EmailTemplate['key'], () => { title: string; about: string }> = {
  invite: () => ({ title: t('Invite'), about: t('When an admin invites someone by email.') }),
  reset: () => ({ title: t('New password'), about: t('When someone forgot their password.') }),
  reminder: () => ({ title: t('Payment reminder'), about: t('The daily summary of bills and SIPs that are due.') }),
};

/** Own words for the emails people get most. */
export function TemplatesSection() {
  const { data, error } = useEmailTemplates();
  return (
    <Section title={t('Email templates')}>
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <Skeleton inset count={2} />}
      {data?.map(template => (
        <TemplateRow key={template.key} template={template} />
      ))}
    </Section>
  );
}

function TemplateRow({ template }: { template: EmailTemplate }) {
  const { title, about } = ABOUT[template.key]();
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-hover">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">
            {title}
            {template.isChanged && <span className="ml-2 font-medium text-muted">{t('Your own words')}</span>}
          </span>
          <span className="block text-small text-muted">{about}</span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      {/* Starts again with what the server saved. */}
      <TemplateForm key={`${template.subject}\n${template.text}`} template={template} />
    </details>
  );
}

function TemplateForm({ template }: { template: EmailTemplate }) {
  const save = useSetTemplate();
  const reset = useResetTemplate();
  const [subject, setSubject] = useState(template.subject);
  const [text, setText] = useState(template.text);
  const busy = save.isPending || reset.isPending;
  // As the server does it. A place that does not exist stays as it is, so a typing mistake is seen.
  const fill = (words: string) => words.replace(/\{(\w+)\}/g, (whole, name: string) => template.samples[name] ?? whole);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({ key: template.key, subject, text });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 px-4 pt-3 pb-4">
      <Field
        label={t('Subject')}
        value={subject}
        required
        maxLength={200}
        autoComplete="off"
        onChange={event => setSubject(event.target.value)}
      />
      <TextArea
        label={t('Text')}
        value={text}
        required
        maxLength={5000}
        hint={t('Filled in when it is sent: {places}', {
          places: Object.keys(template.samples)
            .map(place => `{${place}}`)
            .join(', '),
        })}
        onChange={event => setText(event.target.value)}
      />
      <figure aria-live="off">
        <figcaption className="mb-1 font-semibold">{t('Preview')}</figcaption>
        <div className="rounded-control border border-line bg-page px-3 py-3">
          <p className="border-b border-line pb-2 font-semibold wrap-anywhere">{fill(subject)}</p>
          <p className="pt-2 wrap-anywhere whitespace-pre-wrap">{fill(text).trim()}</p>
        </div>
        <p className="mt-1 text-small text-muted">{t('With made-up names and links.')}</p>
      </figure>
      <Problem error={save.error ?? reset.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" look="main" disabled={busy}>
          {t('Save')}
        </Button>
        {template.isChanged && (
          <Button disabled={busy} onClick={() => reset.mutate(template.key)}>
            {t('Reset to default')}
          </Button>
        )}
      </div>
    </form>
  );
}
