import type { Account, AccountHolds, AccountKind, VaultItem } from '@richebutler/contract';
import { ChevronRight, CreditCard, Landmark, Plus, Share2, TrendingUp, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useAddAccount,
  useAssets,
  useBankBalances,
  useCurrencies,
  useCurrentUser,
  useVault,
} from '@/data/api';
import { lookOf, ACCOUNT_KINDS } from '@/lib/account-look';
import { today } from '@/lib/date';
import { currencyName, parseMoney, parseRate, typedRate } from '@/lib/money';
import { RateField } from '@/pages/foreign-parts';
import { DueText, useCardDues } from '@/pages/card-due';
import { cardTypeLabel } from '@/pages/vault-parts';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, LineInput, MoreOptions, TileChoice } from '@/ui/entry-parts';
import { IconTile } from '@/ui/icon-tile';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { Badge, SpaceBadge } from '@/ui/badge';
import { Columns } from '@/ui/page';

type PlainKind = Exclude<AccountKind, 'loan'>;

const NAME_HINTS: Record<PlainKind, string> = {
  bank: t('Which bank? Such as HDFC Savings'),
  cash: t('What do you call it? Such as Wallet'),
  card: t('Which card? Such as ICICI card'),
  investment: t('What is in it? Such as Mutual funds'),
  other: t('What is it?'),
};

export function AccountsPage() {
  const { data, error } = useAccounts('all');
  const [adding, setAdding] = useState(false);
  const { spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const own = spaces.find(item => item.kind === 'private')?.id;
  const mine = data?.filter(item => item.spaceId === own) ?? [];
  const owedOn = mine.filter(isOwed);
  // Investments have pages of their own under Wealth, so here they are a single row.
  const others = mine.filter(item => item.kind === 'investment');
  const everyday = mine.filter(item => !isOwed(item) && item.kind !== 'investment');
  // Everyone has an empty wallet from the start.
  const isFresh = data?.every(item => item.kind === 'cash' && item.balance === 0);

  const total = data?.reduce((sum, item) => sum + item.balance, 0);
  const owed = data?.reduce((sum, item) => sum + Math.min(0, item.balance), 0) ?? 0;

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Accounts')}</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {total !== undefined && (
        <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">{t('In all accounts')}</p>
              <RollingAmount value={total} className="mt-2 block text-hero font-semibold" />
              {owed < 0 && (
                <p className="mt-2 text-small text-muted">
                  {rich('You have {amount}, and owe {amount2}', {
                    amount: <Amount value={total - owed} />,
                    amount2: <Amount value={owed} />,
                  })}
                </p>
              )}
            </div>
            {canAdd && <AddButton onClick={() => setAdding(true)} />}
          </div>
        </section>
      )}
      {isFresh && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Landmark} title={t('Where is your money?')}>
            {canAdd
              ? t('Start with the bank account you use most, and what is in it today.')
              : t('An owner or editor can add accounts to this space.')}
          </Message>
        </div>
      )}
      {data && (
        <Columns>
          <Section title={t('Accounts')} action={<Sum of={[...everyday, ...others]} />}>
            {everyday.map(item => (
              <AccountRow key={item.id} item={item} />
            ))}
            {others.length > 0 && <OthersRow accounts={others} />}
          </Section>
          <OwedSection accounts={owedOn} />
        </Columns>
      )}
      {data && <OtherSpaces accounts={data.filter(item => item.spaceId !== own)} />}
      <Dialog title={t('Add account')} open={adding} onOpenChange={setAdding}>
        <AccountForm onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

/** What is owed to a bank: cards first, then loans. */
const isOwed = (item: Account) => item.kind === 'card' || item.kind === 'loan';

const HEAD_LINK =
  '-mr-2 flex h-(--control-h) items-center px-2 font-semibold whitespace-nowrap text-accent underline-offset-4 hover:underline';

function Sum({ of }: { of: Account[] }) {
  return <Amount value={sumOf(of)} format="total" className="font-semibold" />;
}

function useSavedCards(): VaultItem[] {
  const { features } = useCurrentUser();
  const vault = useVault();
  return (features.vault && vault.data?.filter(item => item.kind === 'card')) || [];
}

/** How many saved cards without an account of their own show here. The rest is one tap away. */
const SAVED_SHOWN = 4;

/** Credit cards with what is owed and until when, loans, and other saved cards such as debit cards. */
function OwedSection({ accounts }: { accounts: Account[] }) {
  const { features } = useCurrentUser();
  const saved = useSavedCards();
  const cards = accounts.filter(item => item.kind === 'card');
  const loans = accounts.filter(item => item.kind === 'loan');
  const others = saved.filter(item => item.isMine && !cards.some(account => account.id === item.accountId));
  const hasPage = features.vault || features.rewards;
  if (!hasPage && accounts.length === 0) return null;
  return (
    <Section
      title={t('Credit cards and loans')}
      action={
        <span className="flex items-center gap-3">
          {accounts.length > 0 && (
            <span className="whitespace-nowrap max-sm:hidden">
              <Sum of={accounts} />
            </span>
          )}
          {hasPage && (
            <Link to="/cards" className={HEAD_LINK}>
              {t('All cards')}
            </Link>
          )}
        </span>
      }
    >
      {accounts.length + others.length === 0 && <p className="px-4 py-3 text-muted">{t('No card saved yet.')}</p>}
      {[...cards, ...loans].map(item => (
        <AccountRow key={item.id} item={item} ending={saved.find(card => card.accountId === item.id)?.ending} />
      ))}
      {others.slice(0, SAVED_SHOWN).map(item => (
        <SavedCardRow key={item.id} item={item} />
      ))}
    </Section>
  );
}

/** What belongs to families, and cards that someone else shares. Each says where it is from. */
function OtherSpaces({ accounts }: { accounts: Account[] }) {
  const shared = useSavedCards().filter(item => !item.isMine);
  if (accounts.length + shared.length === 0) return null;
  // Together by space, and the cards last, as above.
  const sorted = [...accounts].sort(
    (a, b) => a.spaceName.localeCompare(b.spaceName) || Number(isOwed(a)) - Number(isOwed(b))
  );
  return (
    <Section title={t('Other spaces')} columns action={<Sum of={accounts} />}>
      {sorted.map(item => (
        <AccountRow key={item.id} item={item} badge={<SpaceBadge spaceId={item.spaceId} />} />
      ))}
      {shared.map(item => (
        <SavedCardRow key={item.id} item={item} />
      ))}
    </Section>
  );
}

function SavedCardRow({ item }: { item: VaultItem }) {
  return (
    <Link to="/cards" className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      <IconTile icon={CreditCard} tint={0} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{item.label}</span>
          {!item.isMine && (
            <Badge
              icon={Share2}
              label={item.ownerName}
              title={t('{ownerName} shares this with you', { ownerName: item.ownerName })}
            />
          )}
        </span>
        <span className="block text-small text-muted">{cardTypeLabel(item.cardType)}</span>
      </span>
      {item.ending && <span className="shrink-0 text-muted">•••• {item.ending}</span>}
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </Link>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <Button look="main" onClick={onClick}>
      <Plus size={16} />
      {t('Add account')}
    </Button>
  );
}

interface AccountRowProps {
  item: Account;
  /** Last digits of its saved card. */
  ending?: string | null;
  badge?: ReactNode;
}

/** Loans, deposits and the like have a page with more to say. An account with several funds in it is only an account. */
function pageOf({ id, kind, holds }: Account, hasPages: boolean): string {
  if (hasPages && kind === 'loan' && holds) return `/loans/${id}`;
  if (hasPages && kind === 'investment' && holds && !['fund', 'stock', 'split'].includes(holds))
    return `/investments/${id}`;
  return `/accounts/${id}`;
}

function AccountRow({ item, ending, badge }: AccountRowProps) {
  const { features } = useCurrentUser();
  const look = lookOf(item);
  const differs = useBankBalances().data?.some(found => found.accountId === item.id && !found.agrees);
  const due = useCardDues().get(item.id)?.nextDue;
  const emi = useAssets('all').data?.find(asset => asset.accountId === item.id && item.kind === 'loan')?.monthly;
  return (
    <Link to={pageOf(item, features.investments)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      <IconTile icon={look.icon} tint={look.tint} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <span className="truncate font-semibold">{item.name}</span>
          {badge}
          {differs && (
            <Badge
              isDue
              small
              icon={TriangleAlert}
              label={t('Not what your bank says')}
              title={t('The last message from your bank named another balance. Open the account to compare.')}
            />
          )}
        </p>
        <p className="text-small text-muted">
          {look.label}
          {item.holder && `, ${item.holder}`}
          {ending && ` •••• ${ending}`}
          {emi != null && <>{rich(' · EMI {amount}', { amount: <Amount value={emi} /> })}</>}
          {due && (
            <>
              {' '}
              · <DueText due={due} />
            </>
          )}
        </p>
      </div>
      <span className="shrink-0 text-right">
        <Amount value={item.balance} foreign={item.foreign} format="total" className="block font-semibold" />
        {item.foreign && <Amount value={item.balance} format="total" className="block text-small text-muted" />}
      </span>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </Link>
  );
}

const sumOf = (accounts: Account[]) => accounts.reduce((sum, item) => sum + item.balance, 0);

/** What someone has of one kind of investment, worked out from the Investments page. It opens there. */
function KindRow({ holds, accounts }: { holds: AccountHolds; accounts: Account[] }) {
  const look = lookOf({ kind: 'investment', holds });
  return (
    <Link to={`/investments?kind=${holds}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      <IconTile icon={look.icon} tint={look.tint} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{look.label}</span>
        <span className="block truncate text-small text-muted">{accounts.map(item => item.name).join(', ')}</span>
      </span>
      <Sum of={accounts} />
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </Link>
  );
}

/**
 * Everything that is not for daily use, as one row that opens to show each kind. Only what has a plain balance, without
 * funds, stocks or details, still shows by itself.
 */
function OthersRow({ accounts }: { accounts: Account[] }) {
  const { features } = useCurrentUser();
  const isPlain = (item: Account) => !features.investments || !item.holds;
  const plain = accounts.filter(isPlain);
  // What was sold or closed is worth nothing any more. It stays on the Investments page.
  const held = accounts.filter(item => !isPlain(item) && item.balance !== 0);
  const kinds = [...Map.groupBy(held, item => item.holds!)].sort(([, a], [, b]) => sumOf(b) - sumOf(a));
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 hover:bg-hover [&::-webkit-details-marker]:hidden">
        <IconTile icon={TrendingUp} tint={3} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{t('Others')}</span>
          <span className="block text-small text-muted">{t('Investments and property')}</span>
        </span>
        <Sum of={accounts} />
        <ChevronRight
          size={16}
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
      </summary>
      <div className="divide-y divide-line border-t border-line pl-6">
        {kinds.map(([holds, items]) => (
          <KindRow key={holds} holds={holds} accounts={items} />
        ))}
        {plain.map(item => (
          <AccountRow key={item.id} item={item} />
        ))}
      </div>
    </details>
  );
}

function AccountForm({ onDone }: { onDone: () => void }) {
  const { spaces, features } = useCurrentUser();
  const add = useAddAccount();
  const [kind, setKind] = useState<PlainKind>('bank');
  const [amountText, setAmountText] = useState('');
  const currencies = useCurrencies();
  const [chosenCurrency, setCurrency] = useState('INR');
  const [rateText, setRateText] = useState('');
  // What investments are worth is worked out in rupees.
  const currency = kind === 'investment' ? 'INR' : chosenCurrency;
  const chosenOne = currencies.data?.find(item => item.code === currency);
  const [problem, setProblem] = useState<string>();
  const editable = spaces.filter(item => item.role !== 'viewer');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseMoney(amountText || '0', chosenOne?.decimals);
    if (amount === null) return setProblem(t('Enter the balance as a number, such as 25,000 or 1,250.50.'));
    const rate = currency === 'INR' ? undefined : parseRate(rateText);
    if (rate === null)
      return setProblem(
        t('Enter how many rupees 1 {currencyName} is, such as 92.85.', { currencyName: currencyName(currency, 1) })
      );
    setProblem(undefined);
    add.mutate(
      {
        spaceId: String(data.get('space')),
        name: String(data.get('name')),
        kind,
        holder: String(data.get('holder')),
        currency,
        rate,
        // People type what they owe on a card as a plain number.
        openingBalance: kind === 'card' ? 0 - amount : amount,
        date: today(),
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <TileChoice
          legend={t('What is it?')}
          tiles={ACCOUNT_KINDS.filter(item => !features.investments || item.value !== 'investment')}
          value={kind}
          onChange={setKind}
        />
        {features.investments && (
          <p className="text-small text-muted">
            {rich('Mutual funds, stocks, deposits and property need no account. Add them under {link}.', {
              link: (
                <Link to="/investments" className="font-semibold text-accent underline underline-offset-4">
                  {t('Investments')}
                </Link>
              ),
            })}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <LineInput name="name" hint={NAME_HINTS[kind]} maxLength={80} />
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          required={false}
          currency={currency}
          label={t('{word} today, in {currencyName}', {
            word: kind === 'card' ? t('Owed on it') : t('Balance'),
            currencyName: currencyName(currency),
          })}
          caption={kind === 'card' ? t('What do you owe on it today?') : t('What is in it today?')}
        />
      </div>
      {currency !== 'INR' && (
        <RateField
          currency={currency}
          value={rateText}
          onChange={setRateText}
          hint={t('Used to show what this account is worth. You can change it at any time.')}
        />
      )}
      <MoreOptions
        summary={[kind !== 'investment' && t('Currency'), editable.length > 1 && t('family'), t('holder')]
          .filter(Boolean)
          .join(', ')}
      >
        {kind !== 'investment' && (
          <SelectField
            label={t('Currency')}
            value={currency}
            onChange={event => {
              setCurrency(event.target.value);
              const daily = currencies.data?.find(item => item.code === event.target.value)?.daily;
              setRateText(daily ? typedRate(daily.rate) : '');
            }}
          >
            <option value="INR">{t('Indian rupees')}</option>
            {currencies.data?.map(({ code }) => (
              <option key={code} value={code}>
                {currencyName(code)} ({code})
              </option>
            ))}
          </SelectField>
        )}
        <SelectField
          label={t('Space')}
          name="space"
          defaultValue={editable[0]?.id}
          hint={t('Everyone in a shared space sees the whole account.')}
        >
          {editable.map(item => (
            <option key={item.id} value={item.id}>
              {spaceTitle(item.name)}
            </option>
          ))}
        </SelectField>
        <Field
          label={t('Holder')}
          name="holder"
          maxLength={80}
          autoComplete="off"
          hint={t('Whose money it is, such as Self or Papa.')}
        />
      </MoreOptions>
      <Problem error={problem ?? add.error} />
      <FormButtons label={t('Add account')} busy={add.isPending} />
    </form>
  );
}
