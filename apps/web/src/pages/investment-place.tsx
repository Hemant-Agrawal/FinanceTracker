import type { Account, HoldingKind, InvestmentPlace } from '@richebutler/contract';
import { useState } from 'react';
import { useAccounts, useCurrentUser } from '@/data/api';
import { t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { SelectField } from '@/ui/field';

/** An account that is there, or one that an import makes by itself. */
export interface PlaceChoice {
  id: string;
  name: string;
  spaceId: string;
  spaceName: string;
  /** Empty for a new one. */
  account: Account | null;
}

/** What to send. A new one is made by the server together with what goes into it. */
export const placeOf = ({ account, spaceId, name }: PlaceChoice): InvestmentPlace =>
  account ? { accountId: account.id } : { newAccount: { spaceId, name, holder: null } };

/**
 * Where funds or stocks can go: accounts that hold some already, then those with only a balance, then a new one in each
 * space. An account with a balance comes before a new one, because it often stands for the same money. Empty until the
 * accounts are loaded.
 */
export function usePlaces(holds: HoldingKind, newName: string, used?: Set<string>): PlaceChoice[] | undefined {
  const { spaces } = useCurrentUser();
  const usable = useAccounts('all').data?.filter(
    item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === holds) && !used?.has(item.id)
  );
  return (
    usable && [
      ...usable
        .toSorted((a, b) => Number(!a.holds) - Number(!b.holds))
        .map(({ id, name, spaceId, spaceName, ...rest }) => ({
          id,
          name,
          spaceId,
          spaceName,
          account: { id, name, spaceId, spaceName, ...rest },
        })),
      ...spaces
        .filter(item => item.role !== 'viewer' && item.kind !== 'group')
        .toSorted((a, b) => Number(a.kind !== 'private') - Number(b.kind !== 'private'))
        .map(item => ({ id: `new:${item.id}`, name: newName, spaceId: item.id, spaceName: item.name, account: null })),
    ]
  );
}

/**
 * The one that is chosen. Begins with the first that holds the same kind, or with a new one when there is no other.
 * Someone with only plain balances has to say whether one of them is the same money.
 */
export function useChosenPlace(places: PlaceChoice[] | undefined, isSure = true) {
  const [id, setId] = useState('');
  // Stays as it was, because importing one part adds an account that the next one could take for its own.
  const [startsNew] = useState(!isSure && places?.every(item => !item.account));
  const first = places?.[0];
  const guess = startsNew
    ? places?.find(item => !item.account)
    : isSure && (!first?.account || first.account.holds)
      ? first
      : undefined;
  return { place: places?.find(item => item.id === id) ?? guess, choose: setId };
}

interface PlaceFieldProps {
  label: string;
  hint?: string;
  places: PlaceChoice[];
  place: PlaceChoice | undefined;
  onChoose: (id: string) => void;
}

/** Asks where it goes. With nothing to choose from, there is no question: a new account is made. */
export function PlaceField({ label, hint, places, place, onChoose }: PlaceFieldProps) {
  if (places.length === 1 && !places[0]!.account) return null;
  const plain = places.filter(({ account }) => account && !account.holds && account.balance !== 0);
  const couldBeTwice = !place?.account && plain.length > 0;
  return (
    <SelectField
      label={label}
      required
      value={place?.id ?? ''}
      onChange={event => onChoose(event.target.value)}
      hint={
        couldBeTwice
          ? t('If {names} stands for the same money, choose it, so that nothing counts twice.', {
              names: plain.map(item => item.name).join(', '),
            })
          : hint
      }
    >
      {!place && <option value="">{t('Choose')}</option>}
      {places.map(item => (
        <option key={item.id} value={item.id}>
          {item.account
            ? `${item.name} (${spaceTitle(item.spaceName)})`
            : t('New: {name} ({space})', { name: item.name, space: spaceTitle(item.spaceName) })}
        </option>
      ))}
    </SelectField>
  );
}
