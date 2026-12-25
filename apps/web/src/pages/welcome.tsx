import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { APP_NAME } from '@/config';
import { join, logIn, logOut, queryClient, resetPassword, setUp, useAcceptInvite, useLink, useMe } from '@/data/api';
import { Button } from '@/ui/button';
import { Field, Problem } from '@/ui/field';

const PASSWORD_HINT = 'At least 10 characters. A few random words work well.';

function Welcome({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[400px] flex-col justify-center px-4 py-8">
      <p className="mb-6 text-section font-bold text-accent">{APP_NAME}</p>
      <h1 className="text-title font-bold">{title}</h1>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
      {children && <div className="mt-5">{children}</div>}
    </main>
  );
}

interface CredentialsFormProps {
  action: string;
  /** Which fields to show, besides the password. */
  fields: ('code' | 'name' | 'email')[];
  newPassword?: boolean;
  onSubmit: (values: { code: string; name: string; email: string; password: string }) => Promise<void>;
}

function CredentialsForm({ action, fields, newPassword, onSubmit }: CredentialsFormProps) {
  const { mutate, isPending, error } = useMutation({ mutationFn: onSubmit });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '');
    mutate({ code: value('code'), name: value('name'), email: value('email'), password: value('password') });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {fields.includes('code') && (
        <Field
          label="Setup code"
          name="code"
          required
          autoComplete="off"
          hint="Printed in the server log when it started."
        />
      )}
      {fields.includes('name') && <Field label="Your name" name="name" required maxLength={80} autoComplete="name" />}
      {fields.includes('email') && <Field label="Email" name="email" type="email" required autoComplete="username" />}
      <Field
        label={newPassword ? 'New password' : 'Password'}
        name="password"
        type="password"
        required
        minLength={newPassword ? 10 : undefined}
        maxLength={128}
        autoComplete={newPassword ? 'new-password' : 'current-password'}
        hint={newPassword && PASSWORD_HINT}
      />
      <Problem error={error} />
      <Button type="submit" look="main" disabled={isPending}>
        {action}
      </Button>
    </form>
  );
}

export function LoginPage() {
  return (
    <Welcome title="Log in">
      <CredentialsForm action="Log in" fields={['email']} onSubmit={({ email, password }) => logIn(email, password)} />
      <p className="mt-4 text-muted">Forgot your password? Ask the person who runs this server for a reset link.</p>
    </Welcome>
  );
}

export function SetupPage() {
  return (
    <Welcome title="Set up your server" intro="You will be its first admin. Everyone else joins by invite.">
      <CredentialsForm
        action="Create admin login"
        fields={['code', 'name', 'email']}
        newPassword
        onSubmit={async values => {
          await setUp(values);
          await logIn(values.email, values.password);
        }}
      />
    </Welcome>
  );
}

/** Read once, then removed from the address bar so it does not stay in history or screenshots. */
function useLinkToken(): string {
  const [token] = useState(() => {
    const value = location.hash.slice(1);
    if (value) history.replaceState(history.state, '', location.pathname);
    return value;
  });
  return token;
}

const TO_START = (
  <Link to="/" className="font-semibold text-accent underline underline-offset-4">
    Go to {APP_NAME}
  </Link>
);

export function JoinPage() {
  const token = useLinkToken();
  const link = useLink(token);
  const me = useMe();
  const navigate = useNavigate();
  const accept = useAcceptInvite();

  if (!token || link.error) {
    return (
      <Welcome
        title="This invite does not work"
        intro={link.error?.message ?? 'The link is incomplete. Copy all of it and try again.'}
      >
        {TO_START}
      </Welcome>
    );
  }
  if (!link.data || me.isPending) return <Welcome title="Checking your invite" />;

  const { spaceName, allowsSignup } = link.data;
  if (me.data) {
    if (!spaceName) {
      return (
        <Welcome title="You already have a login" intro="This invite is for someone new. Send it to them instead.">
          {TO_START}
        </Welcome>
      );
    }
    return (
      <Welcome
        title={`Join ${spaceName}`}
        intro={`You are logged in as ${me.data.name}. Your private space stays private.`}
      >
        <Problem error={accept.error} />
        <div className="mt-2 flex gap-2">
          <Button
            look="main"
            disabled={accept.isPending}
            onClick={() => accept.mutate(token, { onSuccess: () => navigate('/') })}
          >
            Join
          </Button>
          <Button onClick={() => void logOut()}>Log out</Button>
        </div>
      </Welcome>
    );
  }
  if (!allowsSignup) {
    return (
      <Welcome title={`Log in to join ${spaceName}`} intro="This invite is for people who already have a login here.">
        <CredentialsForm
          action="Log in"
          fields={['email']}
          onSubmit={({ email, password }) => logIn(email, password)}
        />
      </Welcome>
    );
  }
  return (
    <Welcome
      title={spaceName ? `Join ${spaceName}` : 'Create your login'}
      intro="You also get a private space that only you can see."
    >
      <CredentialsForm
        action="Create login"
        fields={['name', 'email']}
        newPassword
        onSubmit={async values => {
          await join({ token, name: values.name, email: values.email, password: values.password });
          await logIn(values.email, values.password);
          await navigate('/');
        }}
      />
    </Welcome>
  );
}

export function ResetPage() {
  const token = useLinkToken();
  const link = useLink(token);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Welcome title="Password changed" intro="You were logged out on every device. Log in with your new password.">
        {TO_START}
      </Welcome>
    );
  }
  if (!token || link.error || (link.data && link.data.kind !== 'reset')) {
    return (
      <Welcome title="This link does not work" intro={link.error?.message ?? 'Copy the whole link and try again.'}>
        {TO_START}
      </Welcome>
    );
  }
  return (
    <Welcome title="Choose a new password">
      <CredentialsForm
        action="Change password"
        fields={[]}
        newPassword
        onSubmit={async ({ password }) => {
          await resetPassword({ token, password });
          queryClient.removeQueries({ queryKey: ['me'] });
          setDone(true);
        }}
      />
    </Welcome>
  );
}

export function ServerProblemPage({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <Welcome title="Cannot open your money right now" intro={error.message}>
      <Button look="main" onClick={onRetry}>
        Try again
      </Button>
    </Welcome>
  );
}
