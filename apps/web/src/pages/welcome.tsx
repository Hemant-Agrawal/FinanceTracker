import { ArrowRight, KeyRound, LogIn, LogOut, RotateCw, UserPlus, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { APP_NAME } from '@/config';
import {
  chooseOwnPassword,
  didSessionEnd,
  join,
  logIn,
  logOut,
  queryClient,
  resetPassword,
  setUp,
  useAcceptInvite,
  useLink,
  useMe,
} from '@/data/api';
import type { RequestError } from '@/lib/http';
import { NightScene } from '@/signin/night-scene';
import { CodeForm } from '@/signin/code-form';
import { ActionButton, FormMessage, Heading, MAIN_BUTTON, TEXT_LINK } from '@/signin/parts';
import { SignInForm } from '@/signin/sign-in-form';

const HEADLINE = (
  <>
    <p className="text-[60px] leading-[1.02] font-bold tracking-[-0.05em] 2xl:text-[72px]">
      Your money.
      <br />
      Your server.
    </p>
    <p className="mt-6 max-w-[448px] text-[18px] leading-7 text-[#e8eae9]/60">
      Spending, savings and family money in one place, kept where you decide.
    </p>
  </>
);

const START_LINK = (
  <Link to="/" className={`mt-7 ${MAIN_BUTTON}`}>
    <ArrowRight size={18} aria-hidden="true" />
    Go to {APP_NAME}
  </Link>
);

function wrongPassword(error: RequestError) {
  return error.status === 401 ? ('password' as const) : undefined;
}

/** Logins are reset by the server's owner, so this says who to ask instead of sending an email. */
function ForgotPassword() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 text-[14px] leading-5">
      <p className="text-right">
        <button type="button" aria-expanded={open} className={TEXT_LINK} onClick={() => setOpen(!open)}>
          Forgot password?
        </button>
      </p>
      {open && (
        <p role="status" className="mt-2 text-[#e8eae9]/65">
          Ask the person who runs this server for a reset link. It lets you choose a new password.
        </p>
      )}
    </div>
  );
}

function ExistingLoginForm({ onStep }: { onStep?: (needsCode: boolean) => void }) {
  const [message] = useState(() => (didSessionEnd() ? 'Your session ended. Sign in again.' : undefined));
  const [needsCode, setNeedsCode] = useState(false);
  const show = (next: boolean) => {
    setNeedsCode(next);
    onStep?.(next);
  };
  if (needsCode) return <CodeForm onBack={() => show(false)} />;
  return (
    <SignInForm
      action="Sign in"
      icon={LogIn}
      fields={['email']}
      message={message}
      belowPassword={<ForgotPassword />}
      fieldFor={wrongPassword}
      onSubmit={async ({ email, password }) => show((await logIn(email, password)).needsCode)}
    />
  );
}

export function LoginPage() {
  const [needsCode, setNeedsCode] = useState(false);
  return (
    <NightScene headline={HEADLINE}>
      <Heading title={`Sign in to ${APP_NAME}`}>
        {needsCode
          ? 'One more step, because you turned on two-factor codes.'
          : 'Use the email and password you joined with.'}
      </Heading>
      <ExistingLoginForm onStep={setNeedsCode} />
    </NightScene>
  );
}

/** For a login an admin made. Nothing else opens before this is done. */
export function OwnPasswordPage({ name, email }: { name: string; email: string }) {
  return (
    <NightScene>
      <Heading title={`Welcome, ${name}`}>
        Choose a password that only you know. The one you were given stops working.
      </Heading>
      <SignInForm
        action="Save and continue"
        icon={KeyRound}
        fields={['repeat']}
        newPassword
        onSubmit={async ({ password }) => {
          await chooseOwnPassword(password);
          await logIn(email, password);
        }}
      />
    </NightScene>
  );
}

export function SetupPage() {
  return (
    <NightScene>
      <Heading title="Set up your server">You will be its first admin. Everyone else joins by invite.</Heading>
      <SignInForm
        action="Create admin login"
        icon={KeyRound}
        fields={['code', 'name', 'email']}
        newPassword
        fieldFor={error => (error.status === 403 ? 'code' : undefined)}
        onSubmit={async values => {
          await setUp({ code: values.code, name: values.name, email: values.email, password: values.password });
          await logIn(values.email, values.password);
        }}
      />
    </NightScene>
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

function MessagePage({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <NightScene>
      <Heading title={title}>{text}</Heading>
      {children}
    </NightScene>
  );
}

const INCOMPLETE = 'The link is incomplete. Copy all of it and try again.';

export function JoinPage() {
  const token = useLinkToken();
  const link = useLink(token);
  const me = useMe();
  const navigate = useNavigate();
  const accept = useAcceptInvite();

  if (!token || link.error) {
    return (
      <MessagePage title="This invite does not work" text={link.error?.message ?? INCOMPLETE}>
        {START_LINK}
      </MessagePage>
    );
  }
  if (!link.data || me.isPending) return <MessagePage title="Checking your invite" text="One moment." />;

  const { spaceName, allowsSignup } = link.data;
  if (me.data) {
    if (!spaceName) {
      return (
        <MessagePage title="You already have a login" text="This invite is for someone new. Send it to them instead.">
          {START_LINK}
        </MessagePage>
      );
    }
    return (
      <NightScene>
        <Heading title={`Join ${spaceName}`}>
          You are signed in as {me.data.name}. Your private space stays private.
        </Heading>
        <div className="mt-7 flex flex-col gap-4">
          {accept.error && <FormMessage isError>{accept.error.message}</FormMessage>}
          <ActionButton
            icon={Users}
            busy={accept.isPending}
            onClick={() => accept.mutate(token, { onSuccess: () => navigate('/') })}
          >
            Join
          </ActionButton>
          <ActionButton icon={LogOut} plain onClick={() => void logOut()}>
            Log out
          </ActionButton>
        </div>
      </NightScene>
    );
  }
  if (!allowsSignup) {
    return (
      <NightScene>
        <Heading title={`Sign in to join ${spaceName}`}>
          This invite is for people who already have a login here.
        </Heading>
        <ExistingLoginForm />
      </NightScene>
    );
  }
  return (
    <NightScene>
      <Heading title={spaceName ? `Join ${spaceName}` : 'Create your login'}>
        You also get a private space that only you can see.
      </Heading>
      <SignInForm
        action="Create login"
        icon={UserPlus}
        fields={['name', 'email']}
        newPassword
        fieldFor={error => (error.status === 409 ? 'email' : undefined)}
        onSubmit={async values => {
          await join({ token, name: values.name, email: values.email, password: values.password });
          await logIn(values.email, values.password);
          await navigate('/');
        }}
      />
    </NightScene>
  );
}

export function ResetPage() {
  const token = useLinkToken();
  const link = useLink(token);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <MessagePage title="Password changed" text="You were logged out on every device. Sign in with your new password.">
        {START_LINK}
      </MessagePage>
    );
  }
  if (!token || link.error || (link.data && link.data.kind !== 'reset')) {
    return (
      <MessagePage title="This link does not work" text={link.error?.message ?? INCOMPLETE}>
        {START_LINK}
      </MessagePage>
    );
  }
  if (!link.data) return <MessagePage title="Checking your link" text="One moment." />;
  return (
    <NightScene>
      <Heading title="Choose a new password">You will be logged out on your other devices.</Heading>
      <SignInForm
        action="Change password"
        icon={KeyRound}
        fields={['repeat']}
        newPassword
        onSubmit={async ({ password }) => {
          await resetPassword({ token, password });
          queryClient.removeQueries({ queryKey: ['me'] });
          setDone(true);
        }}
      />
    </NightScene>
  );
}

export function ServerProblemPage({ error, busy, onRetry }: { error: Error; busy: boolean; onRetry: () => void }) {
  return (
    <MessagePage title="No connection" text={error.message}>
      <div className="mt-7">
        <ActionButton icon={RotateCw} busy={busy} onClick={onRetry}>
          Try again
        </ActionButton>
      </div>
    </MessagePage>
  );
}
