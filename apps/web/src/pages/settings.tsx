import type { NotificationCategory, Space, SpaceRole } from '@financetracker/contract';
import type { FormEvent } from 'react';
import {
  logOut,
  useAddSpace,
  useChangeMember,
  useChangePassword,
  useCurrentUser,
  useInvite,
  useLogOutOthers,
  useMembers,
  useMuteNotifications,
  useSessions,
  useSetReminders,
} from '@/data/api';
import { SharedLink } from '@/pages/shared-link';
import { Button } from '@/ui/button';

import { Field, Problem, SelectField } from '@/ui/field';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';

const ROLES: { value: SpaceRole; label: string }[] = [
  { value: 'viewer', label: 'Viewer: can look' },
  { value: 'editor', label: 'Editor: can add and change' },
  { value: 'owner', label: 'Owner: also manages people' },
];

export function SettingsPage() {
  const me = useCurrentUser();
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <h1 className="text-title font-bold">Settings</h1>
      <LoginSection />
      {me.spaces
        .filter(space => space.kind === 'family')
        .map(space => (
          <SpaceSection key={space.id} space={space} />
        ))}
      {me.features.family_spaces && <NewSpaceSection />}
      <NotificationsSection />
      {(me.features.bills || me.features.investments) && <RemindersSection />}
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
      <div className="px-4 py-3">
        <p className="font-semibold">{me.name}</p>
        <p className="text-muted">{me.email}</p>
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

function SpaceSection({ space }: { space: Space }) {
  const me = useCurrentUser();
  const members = useMembers(space.id);
  const change = useChangeMember(space.id);
  const invite = useInvite();
  const isOwner = space.role === 'owner';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    invite.mutate({ spaceId: space.id, role: String(new FormData(event.currentTarget).get('role')) as SpaceRole });
  };
  const remove = (userId: string, name: string) => {
    const question =
      userId === me.id
        ? `Leave ${space.name}? You will no longer see its money.`
        : `Remove ${name} from ${space.name}?`;
    if (window.confirm(question)) change.mutate({ userId, role: null });
  };

  return (
    <Section title={space.name}>
      <Problem error={members.error} />
      {members.data?.map(member => (
        <div key={member.userId} className="flex flex-wrap items-center gap-3 px-4 py-2">
          <div className="min-w-40 flex-1">
            <p className="font-semibold">
              {member.name}
              {member.userId === me.id && ' (you)'}
            </p>
            <p className="text-small text-muted">{member.email}</p>
          </div>
          {isOwner ? (
            <select
              aria-label={`Role of ${member.name}`}
              value={member.role}
              disabled={change.isPending}
              onChange={event => change.mutate({ userId: member.userId, role: event.target.value as SpaceRole })}
              className="h-(--control-h) rounded-control border border-field-line bg-surface px-2"
            >
              {ROLES.map(role => (
                <option key={role.value} value={role.value}>
                  {role.label.split(':')[0]}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-muted capitalize">{member.role}</span>
          )}
          {(isOwner || member.userId === me.id) && (
            <Button disabled={change.isPending} onClick={() => remove(member.userId, member.name)}>
              {member.userId === me.id ? 'Leave' : 'Remove'}
            </Button>
          )}
        </div>
      ))}
      {change.error && (
        <div className="px-4 py-3">
          <Problem error={change.error} />
        </div>
      )}
      {isOwner && (
        <form onSubmit={submit} className="flex flex-col items-start gap-3 px-4 py-3">
          <div className="flex w-full flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <SelectField label="Invite someone as" name="role" defaultValue="viewer">
                {ROLES.map(role => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <Button type="submit" disabled={invite.isPending}>
              Create invite link
            </Button>
          </div>
          {me.role !== 'admin' && (
            <p className="text-small text-muted">
              Works for people who already have a login here. New people need an invite from an admin.
            </p>
          )}
          <Problem error={invite.error} />
          <SharedLink link={invite.data} />
        </form>
      )}
    </Section>
  );
}

function NewSpaceSection() {
  const add = useAddSpace();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    add.mutate(String(new FormData(form).get('name')), { onSuccess: () => form.reset() });
  };
  return (
    <Section title="New family space">
      <form onSubmit={submit} className="flex flex-col items-start gap-3 px-4 py-3">
        <p className="text-muted">
          Everyone you invite sees every account in it. Your private space stays yours alone.
        </p>
        <div className="flex w-full flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <Field label="Name" name="name" required maxLength={80} autoComplete="off" placeholder="Home" />
          </div>
          <Button type="submit" disabled={add.isPending}>
            Create space
          </Button>
        </div>
        <Problem error={add.error} />
      </form>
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
