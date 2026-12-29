import { useMutation } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { RequestError } from '@/lib/http';
import { ActionButton, FormMessage, NightField, PasswordRules } from '@/signin/parts';
import { t, translated } from '@/lib/i18n';

const PASSWORD_MIN = 10;

type FieldName = 'code' | 'name' | 'email' | 'password' | 'repeat';
type Values = Record<FieldName, string>;

interface SignInFormProps {
  action: string;
  icon: LucideIcon;
  /** Which fields to show, besides the password. */
  fields: Exclude<FieldName, 'password'>[];
  /** Choosing a password instead of entering an existing one. */
  newPassword?: boolean;
  /** Shown above the first field, for example when a session ended. */
  message?: string;
  /** Shown directly under the password field. */
  belowPassword?: ReactNode;
  /** The field a refused request is about. Anything else is shown above the form. */
  fieldFor?: (error: RequestError) => FieldName | undefined;
  onSubmit: (values: Values) => Promise<unknown>;
}

/** Checked here instead of by the browser, so every message sits under its field and looks the same. */
function check(name: FieldName, input: HTMLInputElement, values: Values, newPassword: boolean): string | undefined {
  const value = values[name];
  if (name === 'code' && !value.trim()) return t('Enter the setup code from the server log.');
  if (name === 'name' && !value.trim()) return t('Enter your name.');
  if (name === 'email' && !value.trim()) return t('Enter your email.');
  if (name === 'email' && !input.validity.valid) return t('Enter a full email, such as name@example.com.');
  if (name === 'password' && !value) return newPassword ? t('Choose a password.') : t('Enter your password.');
  if (name === 'password' && newPassword && value.length < PASSWORD_MIN)
    return t('Use at least {PASSWORD_MIN} characters.', { PASSWORD_MIN });
  if (name === 'repeat' && value !== values.password)
    return t('The two passwords are different. Type the same one again.');
  return undefined;
}

export function SignInForm(props: SignInFormProps) {
  const { action, icon, fields, newPassword = false, message, belowPassword, fieldFor, onSubmit } = props;
  const { mutate, isPending, error, reset } = useMutation({ mutationFn: onSubmit });
  const [problems, setProblems] = useState<Partial<Values>>({});
  const [typed, setTyped] = useState({ password: '', repeat: '' });

  const refusedField = error instanceof RequestError ? fieldFor?.(error) : undefined;
  const errorOf = (name: FieldName) =>
    problems[name] ?? (refusedField === name && error ? translated(error.message) : undefined);
  const clear = (name: FieldName) => {
    if (problems[name]) setProblems({ ...problems, [name]: undefined });
    if (error) reset();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (name: FieldName) => String(data.get(name) ?? '');
    const values: Values = {
      code: read('code'),
      name: read('name'),
      email: read('email'),
      password: read('password'),
      repeat: read('repeat'),
    };
    const found: Partial<Values> = {};
    let first: HTMLInputElement | undefined;
    for (const input of form.querySelectorAll('input')) {
      const name = input.name as FieldName;
      const problem = check(name, input, values, newPassword);
      if (!problem) continue;
      found[name] = problem;
      first ??= input;
    }
    setProblems(found);
    if (first) return first.focus();
    mutate(values, {
      onError: refused => {
        const name = refused instanceof RequestError ? fieldFor?.(refused) : undefined;
        if (name) form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
      },
    });
  };

  const rules = [
    { label: t('At least {PASSWORD_MIN} characters', { PASSWORD_MIN }), met: typed.password.length >= PASSWORD_MIN },
  ];
  if (fields.includes('repeat')) {
    rules.push({
      label: t('Both passwords are the same'),
      met: typed.password !== '' && typed.password === typed.repeat,
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-4">
      {error && !refusedField ? (
        <FormMessage isError>{translated(error.message)}</FormMessage>
      ) : (
        message && <FormMessage>{message}</FormMessage>
      )}
      {fields.includes('code') && (
        <NightField
          label={t('Setup code')}
          name="code"
          autoComplete="off"
          spellCheck={false}
          hint={t('Printed in the server log when it started.')}
          error={errorOf('code')}
          onInput={() => clear('code')}
        />
      )}
      {fields.includes('name') && (
        <NightField
          label={t('Your name')}
          name="name"
          maxLength={80}
          autoComplete="name"
          error={errorOf('name')}
          onInput={() => clear('name')}
        />
      )}
      {fields.includes('email') && (
        <NightField
          label={t('Email')}
          name="email"
          type="email"
          autoComplete="email"
          error={errorOf('email')}
          onInput={() => clear('email')}
        />
      )}
      <div>
        <NightField
          label={newPassword ? t('New password') : t('Password')}
          name="password"
          type="password"
          maxLength={128}
          autoComplete={newPassword ? 'new-password' : 'current-password'}
          error={errorOf('password')}
          onInput={event => {
            clear('password');
            setTyped({ ...typed, password: event.currentTarget.value });
          }}
        />
        {belowPassword}
      </div>
      {fields.includes('repeat') && (
        <NightField
          label={t('Repeat new password')}
          name="repeat"
          type="password"
          maxLength={128}
          autoComplete="new-password"
          error={errorOf('repeat')}
          onInput={event => {
            clear('repeat');
            setTyped({ ...typed, repeat: event.currentTarget.value });
          }}
        />
      )}
      {newPassword && <PasswordRules rules={rules} />}
      <ActionButton type="submit" icon={icon} busy={isPending}>
        {action}
      </ActionButton>
    </form>
  );
}
