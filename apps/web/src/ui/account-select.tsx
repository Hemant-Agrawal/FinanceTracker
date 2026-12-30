import type { Account } from '@richebutler/contract';
import { ChevronDown, Landmark } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useCurrentUser } from '@/data/api';
import { lookOf } from '@/lib/account-look';
import { t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';
import { ChoiceMenu } from '@/ui/choice-menu';
import { TILE, TileText } from '@/ui/tile';

interface AccountSelectProps {
  label: string;
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  hint?: ReactNode;
  disabled?: boolean;
}

const GROUPS = [
  { label: t('Accounts'), kinds: ['bank', 'cash', 'other'] },
  { label: t('Cards and loans'), kinds: ['card', 'loan'] },
  { label: t('Investments'), kinds: ['investment'] },
];

/** Accounts as they are listed everywhere: cards next to loans, because both are owed. */
export const inGroups = (accounts: Account[]) =>
  GROUPS.map(({ label, kinds }) => ({ label, items: accounts.filter(item => kinds.includes(item.kind)) })).filter(
    group => group.items.length > 0
  );

export function AccountSelect({ label, accounts, value, onChange, hint, disabled }: AccountSelectProps) {
  const id = useId();
  const { spaces } = useCurrentUser();
  const ownSpace = spaces.find(item => item.kind === 'private')?.id;
  const chosen = accounts.find(item => item.id === value);
  const look = chosen ? lookOf(chosen) : { icon: Landmark, tint: 0 };
  const nameOf = (item: Account) => (ownSpace === item.spaceId ? item.name : `${item.name} (${item.spaceName})`);
  const groups = inGroups(accounts);
  return (
    <div className="min-w-0">
      <ChoiceMenu
        label={label}
        value={value}
        onChange={onChange}
        options={groups.flatMap(group =>
          group.items.map((item, index) => ({
            value: item.id,
            label: nameOf(item),
            icon: lookOf(item).icon,
            hint: <Amount value={item.balance} foreign={item.foreign} format="total" />,
            heading: index === 0 && groups.length > 1 ? group.label : undefined,
          }))
        )}
      >
        <button type="button" disabled={disabled} aria-describedby={hint ? id : undefined} className={TILE}>
          <TileText icon={look.icon} tint={look.tint} label={label} value={chosen ? nameOf(chosen) : t('Choose')} />
          <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-muted" />
        </button>
      </ChoiceMenu>
      {hint && (
        <p id={id} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
