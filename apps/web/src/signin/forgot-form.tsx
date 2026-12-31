import { useMutation } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { askForReset } from '@/data/api';
import { ActionButton, FormMessage, NightField, TEXT_LINK } from '@/signin/parts';
import { t, translated } from '@/lib/i18n';

/** Sends a reset link by email. What it says is the same for every address, so nobody learns who has a login. */
export function ForgotForm({ onBack }: { onBack: () => void }) {
  const { mutate, isPending, isSuccess, error, reset } = useMutation({ mutationFn: askForReset });
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    const input = event.currentTarget.querySelector('input')!;
    const email = input.value.trim();
    const found = !email
      ? t('Enter your email.')
      : input.validity.valid
        ? undefined
        : t('Enter a full email, such as name@example.com.');
    setProblem(found);
    if (found) return input.focus();
    mutate(email);
  };
  const back = (
    <button type="button" className={`${TEXT_LINK} self-start text-[14px]`} onClick={onBack}>
      {t('Back')}
    </button>
  );
  if (isSuccess) {
    return (
      <div className="mt-7 flex flex-col gap-4">
        <FormMessage>
          {t(
            'If this email has a login here, a link is on its way. It works for 2 hours. Look in your spam folder too, or ask the person who runs this server.'
          )}
        </FormMessage>
        {back}
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-4">
      {error && <FormMessage isError>{translated(error.message)}</FormMessage>}
      <NightField
        label={t('Email')}
        name="email"
        type="email"
        autoFocus
        autoComplete="email"
        maxLength={200}
        error={problem}
        onInput={() => {
          setProblem(undefined);
          if (error) reset();
        }}
      />
      <ActionButton type="submit" icon={Mail} busy={isPending}>
        {t('Send reset link')}
      </ActionButton>
      {back}
    </form>
  );
}
