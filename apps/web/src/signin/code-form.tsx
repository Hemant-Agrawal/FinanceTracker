import { useMutation } from '@tanstack/react-query';
import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { sendCode } from '@/data/api';
import { ActionButton, NightField, TEXT_LINK } from '@/signin/parts';
import { t, translated } from '@/lib/i18n';

/** The second step for people who use an authenticator app. */
export function CodeForm({ onBack }: { onBack: () => void }) {
  const [isBackup, setIsBackup] = useState(false);
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const { mutate, isPending, error, reset } = useMutation({ mutationFn: sendCode });
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    // Apps show the code with a space in the middle.
    const typed = code.replace(/\s/g, '');
    if (!isBackup && !/^\d{6}$/.test(typed)) return setProblem(t('Enter the 6 digits from your authenticator app.'));
    if (!typed) return setProblem(t('Enter one of your backup codes.'));
    setProblem(undefined);
    mutate({ code: typed, isBackup, trustDevice }, { onError: () => setCode('') });
  };
  const clear = () => {
    setProblem(undefined);
    if (error) reset();
  };
  return (
    <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-4">
      <NightField
        key={String(isBackup)}
        label={isBackup ? t('Backup code') : t('Code')}
        name="code"
        autoFocus
        inputMode={isBackup ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        spellCheck={false}
        maxLength={20}
        value={code}
        hint={isBackup ? t('Each one works once.') : t('The 6 digits your authenticator app shows for RicheButler.')}
        error={problem ?? (error ? translated(error.message) : undefined)}
        onChange={event => {
          clear();
          setCode(event.target.value);
        }}
      />
      <label className="flex min-h-10 cursor-pointer items-center gap-3 text-[14px]">
        <input
          type="checkbox"
          checked={trustDevice}
          onChange={event => setTrustDevice(event.target.checked)}
          className="size-4 accent-(--accent)"
        />
        {t('Do not ask on this device for 30 days')}
      </label>
      <ActionButton type="submit" icon={LogIn} busy={isPending}>
        {t('Sign in')}
      </ActionButton>
      <div className="flex justify-between text-[14px]">
        <button type="button" className={TEXT_LINK} onClick={onBack}>
          {t('Back')}
        </button>
        <button
          type="button"
          className={TEXT_LINK}
          onClick={() => {
            clear();
            setCode('');
            setIsBackup(!isBackup);
          }}
        >
          {isBackup ? t('Use my authenticator app') : t('Use a backup code')}
        </button>
      </div>
    </form>
  );
}
