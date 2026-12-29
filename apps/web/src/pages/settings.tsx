import type { NotificationCategory } from '@richebutler/contract';
import { Download, Smartphone } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  logOut,
  useChangePassword,
  useCurrentUser,
  useLogOutOthers,
  useMuteNotifications,
  useSessions,
  useSetReminders,
} from '@/data/api';
import { today } from '@/lib/date';
import { isInstalled, useInstall } from '@/lib/install';
import { canWorkOffline, turnOfflineOff, turnOfflineOn, useOfflineOn, useWaitingEntries } from '@/lib/offline';
import { canPush, isPushOn, turnPushOff, turnPushOn } from '@/lib/push';
import { TwoFactorSection } from '@/pages/two-factor';
import { Avatar } from '@/ui/avatar';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';

export function SettingsPage() {
  const me = useCurrentUser();
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <h1 className="text-title font-bold">Settings</h1>
      <LoginSection />
      <TwoFactorSection />
      <NotificationsSection />
      {(me.features.bills || me.features.investments) && <RemindersSection />}
      <CategoriesSection />
      <DeviceSection />
      <DataSection />
    </div>
  );
}

function LoginSection() {
  const me = useCurrentUser();
  const sessions = useSessions();
  const logOutOthers = useLogOutOthers();
  const changePassword = useChangePassword();
  const others = (sessions.data?.length ?? 1) - 1;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    changePassword.mutate(
      { currentPassword: String(data.get('current')), newPassword: String(data.get('new')) },
      { onSuccess: () => form.reset() }
    );
  };

  return (
    <Section
      title="Your login"
      action={
        <Button small onClick={() => void logOut()}>
          Log out
        </Button>
      }
    >
      <div className="flex items-center gap-4 px-4 py-4">
        <Avatar name={me.name} size="large" />
        <div className="min-w-0">
          <p className="truncate text-section font-semibold">{me.name}</p>
          <p className="truncate text-muted">{me.email}</p>
          <p className="text-small text-muted">{me.role === 'admin' ? 'Server admin' : 'Member'}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p>
          {others > 0
            ? `Also logged in on ${others} other ${others === 1 ? 'device' : 'devices'}.`
            : 'Logged in on this device only.'}
        </p>
        {others > 0 && (
          <Button small disabled={logOutOthers.isPending} onClick={() => logOutOthers.mutate()}>
            Log out others
          </Button>
        )}
      </div>
      <form onSubmit={submit} className="flex flex-col items-start gap-3 px-4 py-3">
        <div className="grid w-full gap-3 md:grid-cols-2">
          <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
          <Field
            label="New password"
            name="new"
            type="password"
            required
            minLength={10}
            maxLength={128}
            autoComplete="new-password"
            hint="At least 10 characters."
          />
        </div>
        <Problem error={changePassword.error} />
        {changePassword.isSuccess && <p role="status">Password changed. Other devices were logged out.</p>}
        <Button type="submit" disabled={changePassword.isPending}>
          Change password
        </Button>
      </form>
    </Section>
  );
}

function CategoriesSection() {
  const { features } = useCurrentUser();
  return (
    <Section title="Categories, rules and bank messages">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p>Add your own categories, rename them, or hide the ones you never use.</p>
        <Link to="/categories" className={`${LINK_BUTTON} shrink-0`}>
          Categories
        </Link>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p>Sort the same shop into the same category by itself.</p>
        <Link to="/rules" className={`${LINK_BUTTON} shrink-0`}>
          Rules
        </Link>
      </div>
      {features.messages && (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <p>Let your phone pass on the text messages of your bank.</p>
          <Link to="/messages" className={`${LINK_BUTTON} shrink-0`}>
            Set up
          </Link>
        </div>
      )}
    </Section>
  );
}

/** What each phone or computer decides for itself. Everything is off at first. */
function DeviceSection() {
  const isOn = useOfflineOn();
  const { id } = useCurrentUser();
  const waiting = useWaitingEntries(id).length;
  const change = useMutation({
    mutationFn: (on: boolean) => (on ? turnOfflineOn() : turnOfflineOff()),
  });
  return (
    <Section title="On this device">
      <PushRow />
      <SwitchRow
        label="Add money without a connection"
        description={
          canWorkOffline
            ? 'Keeps your account names, balances and categories on this device. New entries wait here and are sent later. Turn it on only on your own phone.'
            : 'This needs an address that starts with https.'
        }
        checked={isOn}
        disabled={!canWorkOffline || change.isPending || (isOn && waiting > 0)}
        onChange={on => change.mutate(on)}
      />
      {isOn && waiting > 0 && <p className="px-4 py-3 text-muted">Entries still wait to be sent, so this stays on.</p>}
      {change.error && (
        <div className="px-4 py-3">
          <Problem error={change.error} />
        </div>
      )}
      <InstallRow />
    </Section>
  );
}

function PushRow() {
  const { id } = useCurrentUser();
  const [isOn, setOn] = useState(() => isPushOn(id));
  const change = useMutation({
    mutationFn: (on: boolean) => (on ? turnPushOn(id) : turnPushOff()),
    onSuccess: (_, on) => setOn(on),
  });
  const description = canPush
    ? 'Shows reminders and security messages when the app is closed. They never contain amounts. They travel through the service of your browser’s maker, such as Google or Apple, which cannot read them.'
    : window.isSecureContext
      ? 'This browser cannot show them. On an iPhone, add the app to your home screen first, open it there, and turn this on.'
      : 'This needs an address that starts with https.';
  return (
    <>
      <SwitchRow
        label="Notifications on this device"
        description={description}
        checked={isOn}
        disabled={!canPush || change.isPending}
        onChange={on => change.mutate(on)}
      />
      {change.error && (
        <div className="px-4 py-3">
          <Problem error={change.error} />
        </div>
      )}
    </>
  );
}

/** One tap where the browser allows it, and the way through its menu everywhere else. */
function InstallRow() {
  const install = useInstall();
  if (isInstalled) return null;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold">Install as an app</p>
        <p className="text-small text-muted">
          {install
            ? 'Opens from its own icon, without the bars of the browser.'
            : 'On an iPhone, open the share menu in Safari and choose “Add to Home Screen”. On Android, open the menu of Chrome and choose “Install app”.'}
        </p>
      </div>
      {install && (
        <Button className="shrink-0" onClick={() => void install()}>
          <Smartphone size={16} aria-hidden="true" />
          Install
        </Button>
      )}
    </div>
  );
}

/** Plain links, so the browser saves the files itself and nothing large is held in the page. */
function DataSection() {
  const day = today();
  const files = [
    {
      label: 'Transactions',
      description: 'A CSV table for Excel, Numbers or Google Sheets.',
      href: '/api/export/transactions.csv',
      name: `transactions-${day}.csv`,
    },
    {
      label: 'Everything',
      description: 'A JSON file with accounts, transactions, bills, budgets, investments, goals and splits.',
      href: `/api/export/everything.json?today=${day}`,
      name: `richebutler-${day}.json`,
    },
  ];
  return (
    <Section title="Your data">
      {files.map(file => (
        <div key={file.href} className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="font-semibold">{file.label}</p>
            <p className="text-small text-muted">{file.description}</p>
          </div>
          <a
            href={file.href}
            download={file.name}
            aria-label={`Download ${file.label}`}
            className={`${LINK_BUTTON} shrink-0`}
          >
            <Download size={16} aria-hidden="true" />
            Download
          </a>
        </div>
      ))}
      <p className="px-4 py-3 text-muted">
        Family spaces you belong to are included. Cards and bank details are left out, because these files are not
        encrypted. Keep them somewhere safe.
      </p>
    </Section>
  );
}

const MUTABLE: { category: NotificationCategory; label: string; description: string }[] = [
  {
    category: 'bills',
    label: 'Bills, SIPs and deposits',
    description: 'Payments that need you, and deposits that mature.',
  },
  { category: 'approvals', label: 'AI assistants', description: 'An assistant is waiting for your approval.' },
  { category: 'people', label: 'People', description: 'Someone joins or leaves, or your role changes.' },
];

function NotificationsSection() {
  const { muted } = useCurrentUser();
  const mute = useMuteNotifications();
  return (
    <Section title="Notifications">
      {MUTABLE.map(({ category, label, description }) => (
        <SwitchRow
          key={category}
          label={label}
          description={description}
          checked={!muted.includes(category)}
          disabled={mute.isPending}
          onChange={on => mute.mutate(on ? muted.filter(item => item !== category) : [...muted, category])}
        />
      ))}
      <p className="px-4 py-3 text-muted">Security messages about your login are always on.</p>
      {mute.error && (
        <div className="px-4 py-3">
          <Problem error={mute.error} />
        </div>
      )}
    </Section>
  );
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const hourName = (hour: number) => `${hour % 12 || 12}:00 ${hour < 12 ? 'am' : 'pm'}`;

/** The browser's own name for a timezone, because some have two, such as Asia/Kolkata and Asia/Calcutta. */
const zoneName = (timeZone?: string) => new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone;

function RemindersSection() {
  const { reminders, muted, email } = useCurrentUser();
  const save = useSetReminders();
  const off = muted.includes('bills');
  const device = zoneName();
  return (
    <Section title="Payment reminders">
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <div className="w-full max-w-72">
          <SelectField
            label="Send my daily summary at"
            value={reminders.hour}
            disabled={off || save.isPending}
            onChange={event => save.mutate({ ...reminders, hour: Number(event.target.value) })}
            hint={
              off
                ? 'Turned off under Notifications above.'
                : `${reminders.timezone} time. No message when nothing is due.`
            }
          >
            {HOURS.map(hour => (
              <option key={hour} value={hour}>
                {hourName(hour)}
              </option>
            ))}
          </SelectField>
        </div>
        {device !== zoneName(reminders.timezone) && (
          <Button disabled={save.isPending} onClick={() => save.mutate({ ...reminders, timezone: device })}>
            Use this device’s timezone, {device}
          </Button>
        )}
        <Problem error={save.error} />
      </div>
      <SwitchRow
        label="Also by email"
        description={`To ${email}, if email is set up on this server.`}
        checked={reminders.email}
        disabled={off || save.isPending}
        onChange={on => save.mutate({ ...reminders, email: on })}
      />
      <SwitchRow
        label="Show amounts in emails"
        description="Off keeps them out of inboxes and lock screens."
        checked={reminders.showAmounts}
        disabled={off || !reminders.email || save.isPending}
        onChange={on => save.mutate({ ...reminders, showAmounts: on })}
      />
    </Section>
  );
}
