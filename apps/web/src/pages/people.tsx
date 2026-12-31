import { Column, Columns } from '@/ui/page';
import type { Invitation, Space, SpaceRole } from '@richebutler/contract';
import { ChevronDown, HousePlus, Link2, UserPlus, Users } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useAddSpace,
  useAnswerConnection,
  useAnswerInvitation,
  useChangeMember,
  useConnect,
  useConnectionRequests,
  useContacts,
  useCurrentUser,
  useDisconnect,
  useFriends,
  useGroups,
  useInvitations,
  useInvite,
  useInviteContact,
  useMembers,
  useServerStatus,
  useTakeBackRequest,
} from '@/data/api';
import { SharedLink } from '@/pages/shared-link';
import { GroupTile } from '@/pages/split-with';
import { Standing } from '@/pages/splitting';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { ChoiceMenu } from '@/ui/choice-menu';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { useSpaceParam } from '@/data/space';

const ROLES: { value: SpaceRole; label: string; hint: string }[] = [
  { value: 'viewer', label: t('Can look'), hint: t('Sees everything, changes nothing') },
  { value: 'editor', label: t('Can add and change'), hint: t('Accounts, expenses, bills and goals') },
  { value: 'owner', label: t('Owner'), hint: t('Also manages who is in it') },
];
const roleLabel = (role: SpaceRole) => ROLES.find(item => item.value === role)!.label;

export function PeoplePage() {
  const { spaces, features } = useCurrentUser();
  const [open, setOpen] = useState<'join' | 'family' | 'connect'>();
  const families = spaces.filter(item => item.kind === 'family');
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title font-bold">{t('Family and friends')}</h1>
          <p className="text-muted">{t('Share a home budget, or just split a dinner.')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen('connect')}>
            <UserPlus size={16} />
            {t('Connect')}
          </Button>
          <Button onClick={() => setOpen('join')}>
            <Link2 size={16} />
            {t('Join with a link')}
          </Button>
          {features.family_spaces && (
            <Button look="main" onClick={() => setOpen('family')}>
              <HousePlus size={16} />
              {t('New family space')}
            </Button>
          )}
        </div>
      </div>
      <Columns>
        <Column>
          <Invitations />
          <Requests />
          {families.map(space => (
            <FamilyCard key={space.id} space={space} />
          ))}
          {families.length === 0 && (
            <div className="rounded-card border border-line bg-surface">
              <Message icon={Users} title={t('No family space yet')}>
                {t(
                  'Make one and invite your family, or join theirs with a link they send you. Your private space always stays yours alone.'
                )}
              </Message>
            </div>
          )}
        </Column>
        <Column>
          {features.splitting && <Friends />}
          <Connections />
        </Column>
      </Columns>
      <Dialog
        title={t('Connect with someone')}
        open={open === 'connect'}
        onOpenChange={next => !next && setOpen(undefined)}
      >
        <ConnectForm onDone={() => setOpen(undefined)} />
      </Dialog>
      <Dialog title={t('Join with a link')} open={open === 'join'} onOpenChange={next => !next && setOpen(undefined)}>
        <JoinForm />
      </Dialog>
      <Dialog title={t('New family space')} open={open === 'family'} onOpenChange={next => !next && setOpen(undefined)}>
        <FamilyForm onDone={() => setOpen(undefined)} />
      </Dialog>
    </div>
  );
}

/** Also on the Today page, because someone is waiting for an answer. */
export function Invitations() {
  const { data, error } = useInvitations();
  if (error) return <Problem error={error} />;
  return data?.map(item => <InvitationCard key={item.id} item={item} />);
}

/** People who want to connect, and what you asked yourself. */
function Requests() {
  const { data, error } = useConnectionRequests();
  const answer = useAnswerConnection();
  const takeBack = useTakeBackRequest();
  if (error) return <Problem error={error} />;
  if (!data?.length) return null;
  return (
    <Section title={t('Requests')}>
      {(answer.error ?? takeBack.error) && (
        <div className="px-4 py-3">
          <Problem error={answer.error ?? takeBack.error} />
        </div>
      )}
      {data.map(item => (
        <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
          <Avatar name={item.name ?? item.email} />
          <div className="min-w-40 flex-1">
            <p className="truncate font-semibold">{item.name ?? item.email}</p>
            <p className="truncate text-small text-muted">
              {item.isMine ? t('You asked, no answer yet') : t('Wants to connect, {email}', { email: item.email })}
            </p>
          </div>
          {item.isMine ? (
            <Button small disabled={takeBack.isPending} onClick={() => takeBack.mutate(item.id)}>
              {t('Take back')}
            </Button>
          ) : (
            <span className="flex gap-2">
              <Button small disabled={answer.isPending} onClick={() => answer.mutate({ id: item.id, accept: false })}>
                {t('No')}
              </Button>
              <Button
                small
                look="main"
                disabled={answer.isPending}
                onClick={() => answer.mutate({ id: item.id, accept: true })}
              >
                {t('Connect')}
              </Button>
            </span>
          )}
        </div>
      ))}
    </Section>
  );
}

function Connections() {
  const { data } = useContacts();
  const end = useDisconnect();
  const connected = data?.filter(item => item.connected) ?? [];
  if (connected.length === 0) return null;
  return (
    <Section title={t('Connected')}>
      {end.error && (
        <div className="px-4 py-3">
          <Problem error={end.error} />
        </div>
      )}
      {connected.map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-2.5">
          <Avatar name={item.name} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.name}</span>
            <span className="block truncate text-small text-muted">{item.email}</span>
          </span>
          <Button
            small
            look="quiet"
            disabled={end.isPending}
            aria-label={t('Disconnect from {name}', { name: item.name })}
            onClick={() => {
              if (
                window.confirm(
                  t('Disconnect from {name}? Cards you share with each other stop being visible.', { name: item.name })
                )
              ) {
                end.mutate(item.id);
              }
            }}
          >
            {t('Disconnect')}
          </Button>
        </div>
      ))}
    </Section>
  );
}

function ConnectForm({ onDone }: { onDone: () => void }) {
  const connect = useConnect();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    connect.mutate(String(new FormData(event.currentTarget).get('email')), { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">
        {t(
          'Once connected, you can split, save for a goal, and share a card with each other. They see nothing of your money by that alone.'
        )}
      </p>
      <Field label={t('Their email')} name="email" type="email" required autoFocus autoComplete="off" />
      <p className="text-small text-muted">
        {t(
          'They find your request when they sign in. For their privacy, the app does not say whether this email has a login here.'
        )}
      </p>
      <Problem error={connect.error} />
      <Button type="submit" look="main" disabled={connect.isPending}>
        {t('Ask to connect')}
      </Button>
    </form>
  );
}

function InvitationCard({ item }: { item: Invitation }) {
  const answer = useAnswerInvitation();
  const isFamily = item.kind === 'family';
  return (
    <section
      aria-label={t('Invitation to {spaceName}', { spaceName: item.spaceName })}
      className="flex flex-wrap items-center gap-4 rounded-card border border-accent bg-accent-soft p-4"
    >
      <Avatar name={item.invitedBy} size="large" />
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-section font-semibold">
          {rich('{invitedBy} invited you to {spaceName}', { invitedBy: item.invitedBy, spaceName: item.spaceName })}
        </p>
        <p className="text-muted">
          {isFamily
            ? t('A family space. You {word} the money in it. Your private space stays private.', {
                word: item.role === 'viewer' ? t('can look at') : t('can see and change'),
              })
            : t('A group to split expenses. Nobody in it sees your accounts.')}
        </p>
        <Problem error={answer.error} />
      </div>
      <div className="flex gap-2">
        <Button disabled={answer.isPending} onClick={() => answer.mutate({ id: item.id, accept: false })}>
          {t('Not now')}
        </Button>
        <Button look="main" disabled={answer.isPending} onClick={() => answer.mutate({ id: item.id, accept: true })}>
          {t('Join')}
        </Button>
      </div>
    </section>
  );
}

function FamilyCard({ space }: { space: Space }) {
  const inSpace = useSpaceParam();
  const me = useCurrentUser();
  const members = useMembers(space.id);
  const change = useChangeMember(space.id);
  const [inviting, setInviting] = useState(false);
  const isOwner = space.role === 'owner';

  const remove = (userId: string, name: string) => {
    const question =
      userId === me.id
        ? t('Leave {name}? You will no longer see its money.', { name: space.name })
        : t('Remove {name} from {name2}?', { name, name2: space.name });
    if (window.confirm(question)) change.mutate({ userId, role: null });
  };

  return (
    <Section
      title={spaceTitle(space.name)}
      action={
        <span className="flex items-center gap-2">
          <Link
            to={`/transactions?${new URLSearchParams(inSpace(space.id))}`}
            className="inline-flex min-h-(--control-h-small) items-center px-2 font-semibold text-accent"
          >
            {t('Transactions')}
          </Link>
          {isOwner && (
            <Button small onClick={() => setInviting(true)}>
              <UserPlus size={15} />
              {t('Invite')}
            </Button>
          )}
        </span>
      }
    >
      {!members.data && !members.error && (
        <div aria-busy="true" aria-label={t('Loading')} className="skeleton m-4 h-16" />
      )}
      {members.data?.map(member => (
        <div key={member.userId} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
          <Avatar name={member.name} />
          <div className="min-w-32 flex-1">
            <p className="font-semibold">
              {member.name}
              {member.userId === me.id && t(' (you)')}
            </p>
            <p className="truncate text-small text-muted">{member.email}</p>
          </div>
          {isOwner ? (
            <ChoiceMenu
              label={t('What {name} can do', { name: member.name })}
              value={member.role}
              options={ROLES}
              align="end"
              onChange={role => change.mutate({ userId: member.userId, role })}
            >
              <Button small disabled={change.isPending} aria-label={`${member.name}: ${roleLabel(member.role)}`}>
                {roleLabel(member.role)}
                <ChevronDown size={14} />
              </Button>
            </ChoiceMenu>
          ) : (
            <span className="text-small text-muted">{roleLabel(member.role)}</span>
          )}
          {(isOwner || member.userId === me.id) && (
            <Button
              small
              look="quiet"
              disabled={change.isPending}
              aria-label={
                member.userId === me.id
                  ? t('Leave {name}', { name: space.name })
                  : t('Remove {name}', { name: member.name })
              }
              onClick={() => remove(member.userId, member.name)}
            >
              {member.userId === me.id ? t('Leave') : t('Remove')}
            </Button>
          )}
        </div>
      ))}
      {(change.error ?? members.error) && (
        <div className="px-4 py-3">
          <Problem error={change.error ?? members.error} />
        </div>
      )}
      <Dialog title={t('Invite to {name}', { name: space.name })} open={inviting} onOpenChange={setInviting}>
        <InviteForm spaceId={space.id} joined={members.data?.map(member => member.userId) ?? []} />
      </Dialog>
    </Section>
  );
}

function RoleChips({ value, onChange }: { value: SpaceRole; onChange: (role: SpaceRole) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('What may they do?')}</legend>
      <div className="flex flex-col gap-2">
        {ROLES.map(role => (
          <label
            key={role.value}
            className="flex cursor-pointer items-center gap-3 rounded-control border border-line px-3 py-2 has-checked:border-accent has-checked:bg-accent-soft"
          >
            <input
              type="radio"
              name="role"
              checked={value === role.value}
              onChange={() => onChange(role.value)}
              className="size-4 accent-accent"
            />
            <span>
              <span className="block font-semibold">{role.label}</span>
              <span className="block text-small text-muted">{role.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Someone you know gets it in the app. Anyone else gets a link. */
function InviteForm({ spaceId, joined }: { spaceId: string; joined: string[] }) {
  const me = useCurrentUser();
  const contacts = useContacts();
  const ask = useInviteContact();
  const invite = useInvite();
  const [role, setRole] = useState<SpaceRole>('viewer');
  const [asked, setAsked] = useState<string[]>([]);
  const { data: status } = useServerStatus();
  // The server only writes to strangers for an admin.
  const canEmail = me.role === 'admin' && status?.emailReady;
  const form = useRef<HTMLFormElement>(null);
  const sendByEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email')).trim();
    invite.mutate({ spaceId, role, email }, { onSuccess: () => form.current?.reset() });
  };
  const free = contacts.data?.filter(item => !joined.includes(item.id)) ?? [];
  return (
    <div className="flex flex-col gap-5">
      <RoleChips value={role} onChange={setRole} />
      {free.length > 0 && (
        <div>
          <h3 className="font-semibold">{t('People you know')}</h3>
          <ul className="divide-y divide-line">
            {free.map(item => (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <Avatar name={item.name} />
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                <Button
                  small
                  disabled={ask.isPending || asked.includes(item.id)}
                  aria-label={t('Invite {name}', { name: item.name })}
                  onClick={() =>
                    ask.mutate({ spaceId, role, userId: item.id }, { onSuccess: () => setAsked([...asked, item.id]) })
                  }
                >
                  {asked.includes(item.id) ? t('Invited') : t('Invite')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-col items-start gap-2">
        <h3 className="font-semibold">{t('Someone else')}</h3>
        <p className="text-muted">
          {t('Send them a link, for example on WhatsApp.')}
          {me.role !== 'admin' && t(' It works for people who already have a login here. New people need an admin.')}
        </p>
        {canEmail && (
          <form ref={form} onSubmit={sendByEmail} className="flex w-full flex-wrap items-end gap-2">
            <div className="min-w-44 flex-1">
              <Field label={t('Email')} name="email" type="email" required maxLength={200} autoComplete="off" />
            </div>
            <Button type="submit" disabled={invite.isPending}>
              {t('Email an invite')}
            </Button>
          </form>
        )}
        <Button disabled={invite.isPending} onClick={() => invite.mutate({ spaceId, role })}>
          <Link2 size={16} />
          {t('Make a link')}
        </Button>
        <SharedLink link={invite.data} />
      </div>
      <Problem error={contacts.error ?? ask.error ?? invite.error} />
    </div>
  );
}

function JoinForm() {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('link')).trim();
    // Only the part after # matters, so a link never leads anywhere else than this server.
    const token = text.includes('#') ? text.slice(text.lastIndexOf('#') + 1) : text;
    if (!/^[\w-]{20,200}$/.test(token)) return setProblem(t('This is not a whole invite link. Copy all of it.'));
    void navigate(`/join#${token}`);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">
        {t(
          'Ask your family or friend for an invite link and paste it here. You see what you are joining before you decide.'
        )}
      </p>
      <Field
        label={t('Invite link')}
        name="link"
        required
        autoFocus
        autoComplete="off"
        placeholder={t('https://…/join#…')}
      />
      <Problem error={problem} />
      <Button type="submit" look="main">
        {t('Continue')}
      </Button>
    </form>
  );
}

function FamilyForm({ onDone }: { onDone: () => void }) {
  const contacts = useContacts();
  const add = useAddSpace();
  const [chosen, setChosen] = useState<string[]>([]);
  const [role, setRole] = useState<SpaceRole>('editor');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name'));
    add.mutate({ name, members: chosen.map(userId => ({ userId, role })) }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label={t('What is it called?')}
        name="name"
        required
        maxLength={80}
        autoFocus
        autoComplete="off"
        placeholder={t('Home')}
      />
      {contacts.data && contacts.data.length > 0 && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">{t('Invite people you know')}</legend>
          <div className="flex flex-wrap gap-2">
            {contacts.data.map(item => (
              <Chip
                key={item.id}
                type="checkbox"
                name="contact"
                checked={chosen.includes(item.id)}
                onChange={() =>
                  setChosen(chosen.includes(item.id) ? chosen.filter(id => id !== item.id) : [...chosen, item.id])
                }
              >
                <Avatar name={item.name} size="small" />
                {item.name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {chosen.length > 0 && <RoleChips value={role} onChange={setRole} />}
      <p className="text-small text-muted">
        {t('Everyone in it sees every account you put there. You can invite others with a link afterwards.')}
      </p>
      <Problem error={contacts.error ?? add.error} />
      <Button type="submit" look="main" disabled={add.isPending}>
        {t('Create space')}
      </Button>
    </form>
  );
}

function Friends() {
  const groups = useGroups();
  const friends = useFriends();
  const own = groups.data?.filter(item => item.kind === 'group') ?? [];
  return (
    <>
      {own.length > 0 && (
        <Section title={t('Groups')}>
          {own.map(item => (
            <Link
              key={item.id}
              to={`/splitting/${item.id}`}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover"
            >
              <GroupTile name={item.name} />
              <span className="min-w-0 flex-1 truncate font-semibold">{item.name}</span>
              <Standing balance={item.balance} />
            </Link>
          ))}
        </Section>
      )}
      {friends.data && friends.data.length > 0 && (
        <Section title={t('Friends')}>
          {friends.data.map(item => (
            <div key={item.key} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={item.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{item.name}</span>
                <span className="block text-small text-muted">
                  {item.userId ? t('Has a login') : t('No login needed')}
                </span>
              </span>
            </div>
          ))}
        </Section>
      )}
    </>
  );
}
