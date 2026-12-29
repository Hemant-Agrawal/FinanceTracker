import type { Account, AccountKind } from '@richebutler/contract';
import { ChevronRight, Landmark, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAccounts, useAddAccount, useCurrencies, useCurrentUser } from '@/data/api';
import { lookOf, ACCOUNT_KINDS } from '@/lib/account-look';
import { today } from '@/lib/date';
import { currencyName, parseMoney, parseRate, typedRate } from '@/lib/money';
import { RateField } from '@/pages/foreign-parts';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, IconTile, LineInput, MoreOptions, TileChoice } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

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
  const groups = Map.groupBy(data ?? [], item => item.spaceId);

  const total = data?.reduce((sum, item) => sum + item.balance, 0);
  const owed = data?.reduce((sum, item) => sum + Math.min(0, item.balance), 0) ?? 0;

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">{t('Accounts')}</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {total !== undefined && (
        <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">{t('Net worth')}</p>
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
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Landmark} title={t('Where is your money?')}>
            {canAdd
              ? t('Start with the bank account you use most, and what is in it today.')
              : t('An owner or editor can add accounts to this space.')}
          </Message>
        </div>
      )}
      {[...groups].map(([spaceId, accounts]) => (
        <Section
          key={spaceId}
          title={spaceTitle(accounts[0]!.spaceName)}
          action={
            <Amount
              value={accounts.reduce((sum, item) => sum + item.balance, 0)}
              format="total"
              className="font-semibold"
            />
          }
        >
          {accounts.map(item => (
            <AccountRow key={item.id} item={item} />
          ))}
        </Section>
      ))}
      <Dialog title={t('Add account')} open={adding} onOpenChange={setAdding}>
        <AccountForm onDone={() => setAdding(false)} />
      </Dialog>
    </div>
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

function AccountRow({ item }: { item: Account }) {
  const look = lookOf(item);
  return (
    <Link to={`/accounts/${item.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      <IconTile icon={look.icon} tint={look.tint} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {look.label}
          {item.holder && `, ${item.holder}`}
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

function AccountForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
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
      <TileChoice legend={t('What is it?')} tiles={ACCOUNT_KINDS} value={kind} onChange={setKind} />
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
