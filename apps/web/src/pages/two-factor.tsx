import { Copy, ShieldCheck, ShieldOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { encode } from 'uqr';
import {
  useConfirmTwoFactor,
  useCurrentUser,
  useNewBackupCodes,
  useStartTwoFactor,
  useStopTwoFactor,
  type TwoFactorSetup,
} from '@/data/api';
import { copyText } from '@/lib/copy';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';

type Task = 'on' | 'codes' | 'off';

const TITLES: Record<Task, string> = {
  on: t('Turn on two-factor codes'),
  codes: t('New backup codes'),
  off: t('Turn off two-factor codes'),
};

export function TwoFactorSection() {
  const { twoFactor, role } = useCurrentUser();
  const [task, setTask] = useState<Task>();
  const Icon = twoFactor ? ShieldCheck : ShieldOff;
  return (
    <Section title={t('Two-factor codes')}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Icon size={20} aria-hidden="true" className={`shrink-0 ${twoFactor ? 'text-gain' : 'text-muted'}`} />
        <div className="min-w-0 flex-1 basis-60">
          <p className="font-semibold">{twoFactor ? t('On') : t('Off')}</p>
          <p className="text-small text-muted">
            {twoFactor
              ? t('Logging in also needs a code from your authenticator app.')
              : role === 'admin'
                ? t(
                    'You run this server, so a stolen password would be worst for you. Ask for a code from your phone too.'
                  )
                : t('Asks for a code from your phone too, so a stolen password is not enough.')}
          </p>
        </div>
        {twoFactor ? (
          <div className="flex gap-2">
            <Button onClick={() => setTask('codes')}>{t('New backup codes')}</Button>
            <Button onClick={() => setTask('off')}>{t('Turn off')}</Button>
          </div>
        ) : (
          <Button look="main" onClick={() => setTask('on')}>
            {t('Turn on')}
          </Button>
        )}
      </div>
      <Dialog
        title={task ? TITLES[task] : ''}
        open={task !== undefined}
        onOpenChange={open => !open && setTask(undefined)}
      >
        {task === 'on' && <TurnOn onDone={() => setTask(undefined)} />}
        {task === 'codes' && <NewCodes onDone={() => setTask(undefined)} />}
        {task === 'off' && <TurnOff onDone={() => setTask(undefined)} />}
      </Dialog>
    </Section>
  );
}

interface PasswordStepProps {
  label: string;
  text: string;
  busy: boolean;
  error: Error | null;
  onSubmit: (password: string) => void;
}

/** Everything here asks for the password again, so an unlocked phone is not enough. */
function PasswordStep({ label, text, busy, error, onSubmit }: PasswordStepProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(String(new FormData(event.currentTarget).get('password')));
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">{text}</p>
      <Field
        label={t('Your password')}
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
      />
      <Problem error={error} />
      <FormButtons label={label} busy={busy} />
    </form>
  );
}

function TurnOn({ onDone }: { onDone: () => void }) {
  const start = useStartTwoFactor();
  const [setup, setSetup] = useState<TwoFactorSetup>();
  const [confirmed, setConfirmed] = useState(false);
  if (!setup) {
    return (
      <PasswordStep
        label={t('Continue')}
        text={t('You need an authenticator app on your phone, such as Aegis, 2FAS or Google Authenticator.')}
        busy={start.isPending}
        error={start.error}
        onSubmit={password => start.mutate(password, { onSuccess: setSetup })}
      />
    );
  }
  if (!confirmed) return <Scan setup={setup} onDone={() => setConfirmed(true)} />;
  return <BackupCodes codes={setup.backupCodes} onDone={onDone} />;
}

function Scan({ setup, onDone }: { setup: TwoFactorSetup; onDone: () => void }) {
  const confirm = useConfirmTwoFactor();
  const [code, setCode] = useState('');
  const key = new URL(setup.totpURI).searchParams.get('secret') ?? '';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    confirm.mutate(code.replace(/\s/g, ''), { onSuccess: onDone, onError: () => setCode('') });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">{t('Scan this with your authenticator app. Then type the code it shows.')}</p>
      <QrCode text={setup.totpURI} />
      <details>
        <summary className="cursor-pointer text-center font-semibold text-accent">{t('Cannot scan it?')}</summary>
        <p className="mt-2 text-small text-muted">{t('Add an entry by hand with this key:')}</p>
        <p className="mt-1 rounded-control bg-hover px-3 py-2 font-semibold break-all select-all">
          {key.replace(/(.{4})(?=.)/g, '$1 ')}
        </p>
      </details>
      <Field
        label={t('Code from the app')}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        required
        value={code}
        onChange={event => setCode(event.target.value)}
      />
      <Problem error={confirm.error} />
      <FormButtons label={t('Turn on')} busy={confirm.isPending} />
    </form>
  );
}

/** Always dark on white, because many phones cannot read it the other way round. */
function QrCode({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={t('Code to scan with an authenticator app')}
      shapeRendering="crispEdges"
      className="mx-auto w-52 rounded-control bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <p>
        {rich('{strong} They are shown only once. If you lose your phone, each of them lets you in one time.', {
          strong: <strong>{t('Save these now.')}</strong>,
        })}
      </p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-control bg-hover px-4 py-3 font-semibold">
        {codes.map(code => (
          <li key={code} className="select-all">
            {code}
          </li>
        ))}
      </ul>
      <p className="text-small text-muted">
        {t('Keep them away from this device, for example printed or in a password manager.')}
      </p>
      <div className="flex gap-2">
        <Button look="main" onClick={onDone}>
          {t('I saved them')}
        </Button>
        <Button
          onClick={() =>
            void copyText(codes.join('\n')).then(
              () => setCopied(true),
              () => setCopied(false)
            )
          }
        >
          <Copy size={16} />
          {copied ? t('Copied') : t('Copy')}
        </Button>
      </div>
    </div>
  );
}

function NewCodes({ onDone }: { onDone: () => void }) {
  const make = useNewBackupCodes();
  if (make.data) return <BackupCodes codes={make.data.backupCodes} onDone={onDone} />;
  return (
    <PasswordStep
      label={t('Make new codes')}
      text={t('The old backup codes stop working.')}
      busy={make.isPending}
      error={make.error}
      onSubmit={password => make.mutate(password)}
    />
  );
}

function TurnOff({ onDone }: { onDone: () => void }) {
  const stop = useStopTwoFactor();
  return (
    <PasswordStep
      label={t('Turn off')}
      text={t('Your password alone is then enough to log in.')}
      busy={stop.isPending}
      error={stop.error}
      onSubmit={password => stop.mutate(password, { onSuccess: onDone })}
    />
  );
}
