import { Plus } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useContacts, useCurrentUser, useFriends, useGroup, useGroups, type SplitNow } from '@/data/api';
import type { Sharer } from '@/pages/share-editor';
import { Avatar, tintOf } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { Problem } from '@/ui/field';
import { t } from '@/lib/i18n';

export interface Pick {
  key: string;
  name: string;
  userId: string | null;
}

export interface Chosen {
  groupId?: string;
  friends: Pick[];
}

export const NOBODY: Chosen = { friends: [] };

export function GroupTile({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-control font-semibold ${small ? 'size-6 text-[10px]' : 'size-10'} ${tintOf(name)}`}
    >
      {[...name.trim()][0]?.toUpperCase()}
    </span>
  );
}

/** Everyone who can be tapped: people known from families and groups, once each. */
export function useKnownPeople(): Pick[] {
  const contacts = useContacts().data ?? [];
  const friends = useFriends().data ?? [];
  const known: Pick[] = contacts.map(({ id, name }) => ({ key: id, name, userId: id }));
  // Friends without a login are only a name. Someone with a login who left everything cannot be asked any more.
  for (const friend of friends) {
    // Someone who was invited by name but has not joined yet is there already as a contact.
    const isKnown = known.some(person => person.name.toLowerCase() === friend.name.toLowerCase());
    if (!friend.userId && !isKnown) known.push({ key: friend.key, name: friend.name, userId: null });
  }
  return known;
}

interface FriendChipsProps {
  chosen: Pick[];
  onChange: (chosen: Pick[]) => void;
}

/** Tap people you know, or type a new name. */
export function FriendChips({ chosen, onChange }: FriendChipsProps) {
  const known = useKnownPeople();
  const [name, setName] = useState('');
  const typed = chosen.filter(item => !known.some(person => person.key === item.key));
  const add = () => {
    const clean = name.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    const same = [...known, ...typed].find(person => person.name.toLowerCase() === key);
    const next = same ?? { key, name: clean, userId: null };
    if (!chosen.some(item => item.key === next.key)) onChange([...chosen, next]);
    setName('');
  };
  return (
    <div className="flex flex-wrap gap-2">
      {[...known, ...typed].map(person => {
        const isChosen = chosen.some(item => item.key === person.key);
        return (
          <Chip
            key={person.key}
            type="checkbox"
            name="friend"
            checked={isChosen}
            onChange={() => onChange(isChosen ? chosen.filter(item => item.key !== person.key) : [...chosen, person])}
          >
            <Avatar name={person.name} size="small" />
            {person.name}
          </Chip>
        );
      })}
      <span className="flex items-center gap-1">
        <input
          aria-label={t('Add someone by name')}
          placeholder={t('Add a name')}
          autoComplete="off"
          maxLength={80}
          value={name}
          onChange={event => setName(event.target.value)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key !== 'Enter') return;
            // Adds the name instead of sending the whole form.
            event.preventDefault();
            add();
          }}
          className="h-(--control-h) w-32 rounded-full border border-dashed border-field-line bg-surface px-3.5 placeholder:text-muted max-md:text-base"
        />
        {name.trim() && (
          <Button icon look="quiet" aria-label={t('Add {trim}', { trim: name.trim() })} onClick={add}>
            <Plus size={18} />
          </Button>
        )}
      </span>
    </div>
  );
}

interface SplitWithProps {
  value: Chosen;
  onChange: (value: Chosen) => void;
}

/** Whom to split with: a group that is there, or any people. */
export function SplitWith({ value, onChange }: SplitWithProps) {
  const groups = useGroups();
  const usable = groups.data?.filter(item => item.role !== 'viewer' && item.people > 1) ?? [];
  return (
    <div className="flex flex-col gap-3">
      <Problem error={groups.error} />
      {usable.length > 0 && (
        <div>
          <p className="mb-1.5 text-small text-muted">{t('A group')}</p>
          <div className="flex flex-wrap gap-2">
            {usable.map(item => (
              <Chip
                key={item.id}
                type="radio"
                name="group"
                checked={value.groupId === item.id}
                onChange={() => onChange({ groupId: item.id, friends: [] })}
              >
                <GroupTile name={item.name} small />
                {item.name}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="mb-1.5 text-small text-muted">{usable.length > 0 ? t('Or people') : t('People')}</p>
        <FriendChips chosen={value.friends} onChange={friends => onChange({ friends })} />
      </div>
    </div>
  );
}

/** Who paid, as faces to tap. */
export function PaidBy({
  people,
  value,
  onChange,
}: {
  people: Sharer[];
  value: string;
  onChange: (key: string) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Paid by')}</legend>
      <div className="flex flex-wrap gap-2">
        {people.map(person => (
          <Chip
            key={person.key}
            type="radio"
            name={name}
            checked={value === person.key}
            onChange={() => onChange(person.key)}
          >
            <Avatar name={person.name} size="small" />
            {person.key === 'me' ? t('You') : person.name}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/** The people who share, you first. Empty while nobody is chosen or a group is still loading. */
export function useSharers({ groupId, friends }: Chosen): Sharer[] {
  const me = useCurrentUser();
  const group = useGroup(groupId ?? '', groupId !== undefined);
  if (groupId) {
    if (!group.data) return [];
    const { people, me: own } = group.data;
    return (
      people
        // Someone who left is not part of new expenses.
        .filter(person => person.isMember || !person.userId)
        .map(person => ({ key: person.id === own ? 'me' : person.id, name: person.name }))
        .sort((a, b) => Number(b.key === 'me') - Number(a.key === 'me'))
    );
  }
  if (friends.length === 0) return [];
  return [{ key: 'me', name: me.name }, ...friends.map(({ key, name }) => ({ key, name }))];
}

export const companyOf = ({ groupId, friends }: Chosen): SplitNow['company'] => (groupId ? { groupId } : { friends });
