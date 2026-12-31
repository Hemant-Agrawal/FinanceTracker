import { FileUp } from 'lucide-react';
import type { FormEvent } from 'react';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { canKeepPasswords } from '@/lib/file-password';
import { t } from '@/lib/i18n';

interface PickFileProps {
  label: string;
  accept: string;
  busy: boolean;
  onPick: (file: File) => void;
}

/** A button that opens the device's own window for choosing a file. */
export function PickFile({ label, accept, busy, onPick }: PickFileProps) {
  return (
    <label
      className={`inline-flex h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3 font-semibold text-on-accent transition-opacity focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:opacity-90 ${busy ? 'opacity-60' : ''}`}
    >
      <FileUp size={16} aria-hidden="true" />
      {busy ? t('Reading…') : label}
      <input
        type="file"
        accept={accept}
        disabled={busy}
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
  onOpen: (password: string, keep: boolean) => void;
  onCancel: () => void;
  /** Of a file that came through the server from someone's mail. Offers to keep the password on this device. */
  canKeep?: boolean;
}

/** For statements that arrive by mail, so the next one is read without asking. */
export function KeepPassword() {
  if (!canKeepPasswords) return null;
  return (
    <label className="flex min-h-6 cursor-pointer items-start gap-2.5 text-small">
      <input type="checkbox" name="keep" className="mt-0.5 size-4 shrink-0 accent-(--accent)" />
      {t('Remember the password on this device, and read new statements from my mail by itself')}
    </label>
  );
}

/** For a protected PDF. The password is used on this device and never sent. */
export function PasswordForm({ name, busy, error, onOpen, onCancel, canKeep }: PasswordFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const data = new FormData(event.currentTarget);
    onOpen(String(data.get('password')), data.get('keep') !== null);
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
        hint={
          canKeep
            ? t('The file is opened on this device. Its password and your PAN are not sent to the server.')
            : t(
                'The email with the file usually says what it is. The file is opened on this device. The file and its password are not sent to the server.'
              )
        }
      />
      {canKeep && <KeepPassword />}
      <Problem error={error} />
      <FormButtons label={t('Open file')} busy={busy} onCancel={onCancel} />
    </form>
  );
}
