import { Fingerprint } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAddPasskey, usePasskeys, useRemovePasskey } from '@/data/api';
import { formatTime } from '@/lib/date';
import { canUsePasskeys, deviceName, type Passkey } from '@/lib/passkey';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

export function PasskeysSection() {
  const { data: passkeys, error } = usePasskeys();
  const [isAdding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Passkey>();
  return (
    <Section title={t('Passkeys')}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Fingerprint size={20} aria-hidden="true" className="shrink-0 text-muted" />
        <p className="min-w-0 flex-1 basis-60 text-muted">
          {canUsePasskeys
            ? t('Log in with your finger, face or screen lock instead of your password.')
            : t('These need an address with a name that starts with https, and a browser that knows passkeys.')}
        </p>
        {canUsePasskeys && <Button onClick={() => setAdding(true)}>{t('Add a passkey')}</Button>}
      </div>
      {!passkeys && !error && <Skeleton inset count={1} />}
      {passkeys?.map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{nameOf(item)}</p>
            <p className="text-small text-muted">
              {rich('Added {createdAt}', { createdAt: formatTime(item.createdAt) })}
            </p>
          </div>
          <Button small aria-label={t('Remove {item}', { item: nameOf(item) })} onClick={() => setRemoving(item)}>
            {t('Remove')}
          </Button>
        </div>
      ))}
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      <Dialog title={t('Add a passkey')} open={isAdding} onOpenChange={setAdding}>
        <AddForm onDone={() => setAdding(false)} />
      </Dialog>
      <Dialog
        title={t('Remove {word}', { word: removing ? nameOf(removing) : '' })}
        open={removing !== undefined}
        onOpenChange={open => !open && setRemoving(undefined)}
      >
        {removing && <RemoveForm passkey={removing} onDone={() => setRemoving(undefined)} />}
      </Dialog>
    </Section>
  );
}

const nameOf = (passkey: Passkey) => passkey.name || t('Passkey');

const PASSWORD = {
  label: t('Your password'),
  name: 'password',
  type: 'password',
  required: true,
  autoComplete: 'current-password',
} as const;

function AddForm({ onDone }: { onDone: () => void }) {
  const add = useAddPasskey();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    add.mutate(
      { name: String(data.get('name')).trim(), password: String(data.get('password')) },
      { onSuccess: onDone }
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">
        {t('Your device then asks for your finger, face or screen lock. That stays on the device.')}
      </p>
      <Field label={t('Name for it')} name="name" required maxLength={60} defaultValue={deviceName()} />
      <Field {...PASSWORD} autoFocus />
      <Problem error={add.error} />
      <FormButtons label={t('Continue')} busy={add.isPending} />
    </form>
  );
}

function RemoveForm({ passkey, onDone }: { passkey: Passkey; onDone: () => void }) {
  const remove = useRemovePasskey();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    remove.mutate({ id: passkey.id, password }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">
        {t('It can no longer log in here. Your device may still show it until you delete it there too.')}
      </p>
      <Field {...PASSWORD} autoFocus />
      <Problem error={remove.error} />
      <FormButtons label={t('Remove')} busy={remove.isPending} />
    </form>
  );
}
