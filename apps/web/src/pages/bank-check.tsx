import { Columns } from '@/ui/page';
import { AccountLink } from '@/ui/account-link';
import type { BankFinding, BankFindingKind, SavingsCheck } from '@richebutler/contract';
import {
  BadgePercent,
  Check,
  CircleCheck,
  Copy,
  Landmark,
  Percent,
  Receipt,
  TrendingUp,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useBankCheck, useCurrentUser, useSetFindingDone, useSetSavingsRate } from '@/data/api';
import { formatDay, formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { IconTile } from '@/ui/icon-tile';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { SharedMark } from '@/ui/shared-mark';

const LOOKS: Record<BankFindingKind, { title: string; icon: LucideIcon; tint: number }> = {
  charge: { title: t('Fee of the bank'), icon: Receipt, tint: 4 },
  double: { title: t('Paid twice'), icon: Copy, tint: 2 },
  dearer: { title: t('Got dearer'), icon: TrendingUp, tint: 2 },
  interest: { title: t('Too little interest'), icon: Percent, tint: 1 },
  loan: { title: t('Loan does not add up'), icon: Landmark, tint: 4 },
  maturity: { title: t('Deposit paid too little'), icon: Landmark, tint: 0 },
  reward: { title: t('Too little cashback'), icon: BadgePercent, tint: 3 },
};

const dayOf = (day: string) => (day.slice(0, 4) === today().slice(0, 4) ? formatDay(day) : formatFullDay(day));

/** Fees, double payments and missing interest: what is worth a call to the bank. */
export function BankCheckPage() {
  const { features } = useCurrentUser();
  const { data, error } = useBankCheck();
  const [showDone, setShowDone] = useState(false);
  if (!features.checks) return <NotFoundPage />;
  const open = data?.findings.filter(item => !item.done) ?? [];
  const done = data?.findings.filter(item => item.done) ?? [];
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{t('Bank check')}</h1>
        <p className="max-w-prose text-muted">
          {t('Did the bank get it right? These are hints from what is written down here, not proof.')}
        </p>
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-60 rounded-card" />}
      {data && (
        <Columns>
          <Section title={open.length > 0 ? t('Worth asking about') : t('Findings')}>
            {open.map(item => (
              <Finding key={item.key} item={item} />
            ))}
            {open.length === 0 && (
              <Message icon={CircleCheck} title={t('Nothing odd found')}>
                {data.looked === 0
                  ? t('Import a statement first. Then fees, double payments and dearer subscriptions show up here.')
                  : t('{count} payments of the last year were looked at.', { count: data.looked })}
              </Message>
            )}
            {done.length > 0 && (
              <button
                onClick={() => setShowDone(!showDone)}
                aria-expanded={showDone}
                className="h-11 w-full px-4 text-left font-semibold text-accent"
              >
                {showDone ? t('Hide what is done') : t('Show {count} done', { count: done.length })}
              </button>
            )}
            {showDone && done.map(item => <Finding key={item.key} item={item} />)}
          </Section>
          {data.savings.length > 0 && <Savings items={data.savings} />}
        </Columns>
      )}
    </div>
  );
}

function describe(item: BankFinding): ReactNode {
  const amounts = {
    expected: <Amount value={item.expected ?? 0} />,
    actual: <Amount value={item.actual ?? 0} />,
  };
  switch (item.kind) {
    case 'charge':
      return t('{account}, {date}', { account: item.account, date: dayOf(item.date) });
    case 'double':
      return t('From {account}, the second time on {date}', { account: item.account, date: dayOf(item.date) });
    case 'dearer':
      return rich('{expected} before, {actual} since {date}', { ...amounts, date: dayOf(item.date) });
    case 'interest':
      return rich('{actual} came on {date}. Your rate gives about {expected}.', { ...amounts, date: dayOf(item.date) });
    case 'loan':
      return rich('{actual} owed on {date}. Your EMIs and the rate give {expected}.', {
        ...amounts,
        date: dayOf(item.date),
      });
    case 'maturity':
      return rich('{actual} came back instead of {expected}. Part of it can be tax.', amounts);
    case 'reward':
      return rich('The bank gave {actual} instead of {expected}, until {date}', { ...amounts, date: dayOf(item.date) });
  }
}

function Finding({ item }: { item: BankFinding }) {
  const setDone = useSetFindingDone();
  const { title, icon, tint } = LOOKS[item.kind];
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 ${item.done ? 'text-muted' : ''}`}>
      <IconTile icon={icon} tint={tint} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          <span className="font-semibold">{title}.</span> {describe(item)}
          <SharedMark spaceId={item.spaceId} />
        </p>
        <Problem error={setDone.error} />
      </div>
      <span className="text-right font-semibold">
        <Amount value={item.amount} className="block" />
        {item.kind === 'dearer' && <span className="block text-small text-muted">{t('more a month')}</span>}
      </span>
      {item.canEdit && (
        <Button
          small
          disabled={setDone.isPending}
          aria-label={
            item.done ? t('Not done: {name}', { name: item.name }) : t('Mark {name} as done', { name: item.name })
          }
          onClick={() => setDone.mutate({ spaceId: item.spaceId, key: item.key, done: !item.done })}
        >
          {item.done ? <Undo2 size={14} /> : <Check size={14} />}
          {item.done ? t('Not done') : t('Done')}
        </Button>
      )}
    </div>
  );
}

const percent = (rate: number) => `${(rate / 100).toFixed(2).replace(/\.?0+$/, '')}%`;

function Savings({ items }: { items: SavingsCheck[] }) {
  const [opened, setOpened] = useState<SavingsCheck>();
  return (
    <Section title={t('What your savings accounts pay')}>
      {items.map(item => (
        <div key={item.accountId} className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              <AccountLink id={item.accountId}>{item.account}</AccountLink>
            </p>
            <p className="text-small text-muted">
              {item.paid
                ? rich('About {rate} a year: {interest} from {from} to {to}', {
                    rate: <strong className="text-ink">{percent(item.paid.rate)}</strong>,
                    interest: <Amount value={item.paid.interest} />,
                    from: dayOf(item.paid.from),
                    to: dayOf(item.paid.to),
                  })
                : t('Not known yet. It takes interest twice in the same account.')}
            </p>
          </div>
          {item.canEdit && (
            <Button small onClick={() => setOpened(item)}>
              {item.rate === null ? t('Enter rate') : t('Rate {rate}', { rate: percent(item.rate) })}
            </Button>
          )}
        </div>
      ))}
      <Dialog
        title={t('Interest of {account}', { account: opened?.account ?? '' })}
        open={opened !== undefined}
        onOpenChange={next => !next && setOpened(undefined)}
      >
        {opened && <RateForm item={opened} onDone={() => setOpened(undefined)} />}
      </Dialog>
    </Section>
  );
}

function RateForm({ item, onDone }: { item: SavingsCheck; onDone: () => void }) {
  const save = useSetSavingsRate();
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('rate')).replace(/[%\s]/g, '').replace(',', '.');
    const rate = text === '' ? null : Math.round(Number(text) * 100);
    if (rate !== null && !(rate >= 1 && rate <= 2000)) return setProblem(t('Enter a rate between 0.01 and 20.'));
    save.mutate({ accountId: item.accountId, rate }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label={t('Interest, % a year')}
        name="rate"
        inputMode="decimal"
        autoComplete="off"
        placeholder="3"
        defaultValue={item.rate === null ? '' : String(item.rate / 100)}
        hint={t('From the website of your bank. Leave it empty to stop comparing.')}
      />
      <Problem error={problem ?? save.error} />
      <FormButtons label={t('Save')} busy={save.isPending} />
    </form>
  );
}
