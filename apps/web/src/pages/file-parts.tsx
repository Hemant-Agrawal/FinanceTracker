import { FileUp } from 'lucide-react';
import type { FormEvent } from 'react';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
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
  onOpen: (password: string) => void;
  onCancel: () => void;
}

/** For a protected PDF. The password is used on this device and never sent. */
export function PasswordForm({ name, busy, error, onOpen, onCancel }: PasswordFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onOpen(String(new FormData(event.currentTarget).get('password')));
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
        hint={t(
          'The email with the file usually says what it is. The file is opened on this device. The file and its password are not sent to the server.'
        )}
      />
      <Problem error={error} />
      <FormButtons label={t('Open file')} busy={busy} onCancel={onCancel} />
    </form>
  );
}
