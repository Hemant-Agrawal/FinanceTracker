import type { FilePassword, StatementFile } from '@richebutler/contract';
import { Download, FileText, FileUp, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useFilePasswords,
  useRemovePassword,
  useRemoveStatement,
  useSavePassword,
  useStatements,
} from '@/data/statements';
import { openPasswords } from '@/lib/with-password';
import { formatFullDay, formatTime } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { addressOfStatement } from '@/pages/kept-files';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

/** Every file that something was imported from, and the passwords that open them. */
export function StatementsPage() {
  const { data, error } = useStatements();
  const [accountId, setAccountId] = useState('');
  const accounts = [...new Map(data?.flatMap(file => file.accounts).map(item => [item.id, item.name]))].sort((a, b) =>
    a[1].localeCompare(b[1])
  );
  const shown = data?.filter(file => !accountId || file.accounts.some(item => item.id === accountId));
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="text-title font-bold">{t('Statements')}</h1>
          <p className="mt-1 max-w-prose text-muted">
            {t(
              'The original files you imported, exactly as they came. They are encrypted on your server, and only you see them, also when an account is shared.'
            )}
          </p>
        </div>
        <Link to="/import" className={LINK_BUTTON}>
          <FileUp size={16} aria-hidden="true" />
          {t('Import a statement')}
        </Link>
      </div>
      <Problem error={error} />
      {/* The files first, also on phones. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
          {data?.length === 0 && (
            <div className="rounded-card border border-line bg-surface">
              <Message icon={FileText} title={t('No statements yet')}>
                {t('From now on, each file you import is kept here. Older imports only kept their rows.')}
              </Message>
            </div>
          )}
          {shown && data!.length > 0 && (
            <Section title={t('Files')}>
              {accounts.length > 1 && (
                <div className="px-4 py-3">
                  <div className="max-w-96">
                    <SelectField
                      label={t('Account')}
                      value={accountId}
                      onChange={event => setAccountId(event.target.value)}
                    >
                      <option value="">{t('All accounts')}</option>
                      {accounts.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                </div>
              )}
              {shown.map(file => (
                <FileRow key={file.id} file={file} />
              ))}
            </Section>
          )}
        </div>
        <Passwords />
      </div>
    </div>
  );
}

function periodOf({ from, to }: StatementFile): string | null {
  if (!to) return null;
  if (!from) return t('until {to}', { to: formatFullDay(to) });
  return from === to ? formatFullDay(to) : t('{from} to {to}', { from: formatFullDay(from), to: formatFullDay(to) });
}

function FileRow({ file }: { file: StatementFile }) {
  const remove = useRemoveStatement();
  const about = [file.accounts.map(item => item.name).join(', '), periodOf(file)].filter(Boolean).join(', ');
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-semibold wrap-anywhere">{file.name}</p>
        {about && <p className="text-small">{about}</p>}
        <p className="text-small text-muted">
          {rich('Kept {createdAt}', { createdAt: formatTime(file.createdAt) })}
          {file.isLocked && `. ${t('Opens with its password.')}`}
        </p>
        <Problem error={remove.error} />
      </div>
      <a
        href={addressOfStatement(file.id)}
        target="_blank"
        rel="noreferrer"
        aria-label={t('Open {name}', { name: file.name })}
        className={LINK_BUTTON}
      >
        <Download size={16} aria-hidden="true" />
        <span className="max-sm:sr-only">{t('Open')}</span>
      </a>
      <Button
        icon
        look="quiet"
        disabled={remove.isPending}
        aria-label={t('Delete {name}', { name: file.name })}
        onClick={() =>
          window.confirm(t('Delete the file {name}? The transactions that came from it stay.', { name: file.name })) &&
          remove.mutate(file.id)
        }
      >
        <Trash2 size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}

function Passwords() {
  const { data, error } = useFilePasswords();
  const [isAdding, setAdding] = useState(false);
  return (
    <Section
      title={t('Passwords of files')}
      action={
        <Button small onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden="true" />
          {t('Add')}
        </Button>
      }
    >
      <div className="flex gap-3 px-4 py-3 text-muted">
        <KeyRound size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>
          {t(
            'Saved passwords are tried by themselves when you choose a protected file. If you would rather not save one, write down a hint. Both are encrypted, and only you see them.'
          )}
        </p>
      </div>
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {data?.map(item => (
        <PasswordRow key={item.id} item={item} />
      ))}
      <Dialog title={t('Password of a file')} open={isAdding} onOpenChange={setAdding}>
        <PasswordFields onDone={() => setAdding(false)} />
      </Dialog>
    </Section>
  );
}

const SHOWN_FOR = 30_000;

function PasswordRow({ item }: { item: FilePassword }) {
  const remove = useRemovePassword();
  const [password, setPassword] = useState<string>();
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    if (!password) return;
    const hide = () => setPassword(undefined);
    const timer = setTimeout(hide, SHOWN_FOR);
    document.addEventListener('visibilitychange', hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [password]);
  const show = async () => {
    setProblem(undefined);
    try {
      setPassword((await openPasswords()).find(one => one.id === item.id)?.password);
    } catch (error) {
      setProblem((error as Error).message);
    }
  };
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-semibold wrap-anywhere">{item.label}</p>
        {item.hint && <p className="text-small text-muted wrap-anywhere">{item.hint}</p>}
        {password && <p className="font-mono wrap-anywhere">{password}</p>}
        {!item.hasPassword && !item.hint && (
          <p className="text-small text-muted">{t('This cannot be read any more. Enter it again.')}</p>
        )}
        <Problem error={problem ?? remove.error} />
      </div>
      {item.hasPassword && (
        <Button
          small
          aria-label={
            password
              ? t('Hide the password of {name}', { name: item.label })
              : t('Show the password of {name}', { name: item.label })
          }
          onClick={() => (password ? setPassword(undefined) : void show())}
        >
          {password ? t('Hide') : t('Show')}
        </Button>
      )}
      <Button
        small
        icon
        look="quiet"
        disabled={remove.isPending}
        aria-label={t('Delete {name}', { name: item.label })}
        onClick={() =>
          window.confirm(t('Delete {name}? This cannot be undone.', { name: item.label })) && remove.mutate(item.id)
        }
      >
        <Trash2 size={14} aria-hidden="true" />
      </Button>
    </div>
  );
}

function PasswordFields({ onDone }: { onDone: () => void }) {
  const save = useSavePassword();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name)) || null;
    save.mutate({ label: read('label') ?? '', password: read('password'), hint: read('hint') }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label={t('What is it for?')}
        name="label"
        required
        autoFocus
        maxLength={80}
        autoComplete="off"
        placeholder={t('HDFC card')}
        hint={t('With a name that is already there, the new password takes the place of the old one.')}
      />
      <Field
        label={t('Password')}
        name="password"
        type="password"
        maxLength={200}
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        hint={t('Leave it empty to save only a hint.')}
      />
      <Field
        label={t('Hint')}
        name="hint"
        maxLength={200}
        autoComplete="off"
        placeholder={t('First four letters of my name, then day and month of birth')}
      />
      <Problem error={save.error} />
      <FormButtons label={t('Save')} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}
