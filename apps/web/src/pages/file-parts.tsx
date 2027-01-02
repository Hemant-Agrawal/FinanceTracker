import { FileUp } from 'lucide-react';
import type { FormEvent } from 'react';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { useFilePasswords } from '@/data/statements';
import { t } from '@/lib/i18n';

interface PickFileProps {
  label: string;
  accept: string;
  busy: boolean;
  /** Something else has to be chosen first. */
  disabled?: boolean;
  onPick: (file: File) => void;
}

/** A button that opens the device's own window for choosing a file. */
export function PickFile({ label, accept, busy, disabled = false, onPick }: PickFileProps) {
  return (
    <label
      className={`inline-flex h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3 font-semibold text-on-accent transition-opacity focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:opacity-90 ${busy || disabled ? 'opacity-60' : ''}`}
    >
      <FileUp size={16} aria-hidden="true" />
      {busy ? t('Reading…') : label}
      <input
        type="file"
        accept={accept}
        disabled={busy || disabled}
        className="sr-only"
        onChange={event => {
          const input = event.currentTarget;
          const picked = input.files?.[0];
          // Lets the same file be picked again after a correction.
          input.value = '';
          if (picked) onPick(picked);
        }}
      />
    </label>
  );
}

interface PasswordFormProps {
  name: string;
  busy: boolean;
  error: string | undefined;
  onOpen: (password: string, remember: boolean) => void;
  onCancel: () => void;
  /** Of a file from someone's mail, where new ones are then read by themselves. */
  isMailed?: boolean;
}

export function RememberPassword({ isMailed }: { isMailed?: boolean }) {
  return (
    <label className="flex min-h-6 cursor-pointer items-start gap-2.5 text-small">
      <input type="checkbox" name="remember" className="mt-0.5 size-4 shrink-0 accent-(--accent)" />
      {isMailed
        ? t('Remember the password, and read new statements from my mail by itself')
        : t('Remember the password for the next file. It is saved encrypted on your server.')}
    </label>
  );
}

/** What someone wrote down to remember their passwords by. */
export function PasswordHints() {
  const hints = useFilePasswords().data?.filter(item => item.hint) ?? [];
  if (hints.length === 0) return null;
  return (
    <div className="rounded-control bg-hover px-3 py-2 text-small">
      <p className="font-semibold">{t('Your hints')}</p>
      <ul>
        {hints.map(item => (
          <li key={item.id} className="wrap-anywhere">
            {item.label}: {item.hint}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** For a protected PDF that no saved password opens. It is opened on this device. */
export function PasswordForm({ name, busy, error, onOpen, onCancel, isMailed }: PasswordFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const data = new FormData(event.currentTarget);
    onOpen(String(data.get('password')), data.get('remember') !== null);
  };
  return (
    <form onSubmit={submit} className="flex w-full max-w-96 flex-col gap-4">
      <Field
        label={t('Password of {name}', { name })}
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        hint={t('The email with the file usually says what it is. The file is opened on this device.')}
      />
      <PasswordHints />
      <RememberPassword isMailed={isMailed} />
      <Problem error={error} />
      <FormButtons label={t('Open file')} busy={busy} onCancel={onCancel} />
    </form>
  );
}
