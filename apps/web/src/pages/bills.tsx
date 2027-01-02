import { Column, Columns } from '@/ui/page';
import { Skeleton } from '@/ui/skeleton';
import { AccountLink } from '@/ui/account-link';
import type { Account, Bill, BillKind, Frequency } from '@richebutler/contract';
import { CalendarClock, Check, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useBills,
  useCategories,
  useCurrentUser,
  useMembers,
  useRemoveBill,
  useSaveBill,
  useSkipPayment,
  useToday,
  useUndoBill,
  type BillUndo,
} from '@/data/api';
import { daysBetween, endOfMonth, formatDay, formatFullDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { KINDS, kindOf } from '@/pages/bill-kinds';
import { DueText, PayDialog } from '@/pages/bill-parts';
import { NotFoundPage } from '@/pages/not-found';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog, useLastOpened } from '@/ui/dialog';
import { AccountSelect } from '@/ui/account-select';
import { BigAmount, FormButtons, LineInput, MoreOptions, TextChips, TileChoice, typed } from '@/ui/entry-parts';
import { DayField, TODAY_OR_TOMORROW } from '@/ui/day-field';
import { CategoryPicker } from '@/ui/category-picker';
import { IconTile } from '@/ui/icon-tile';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { lower, rich, t } from '@/lib/i18n';
import { spaceTitle, categoryTitle } from '@/lib/wording';
import { SharedMark } from '@/ui/shared-mark';

const NAME_HINTS: Record<BillKind, string> = {
  bill: t('Which bill? Such as rent'),
  subscription: t('Which one? Such as Netflix'),
  sip: t('Which fund?'),
  emi: t('Which loan?'),
  insurance: t('Which policy?'),
  card: t('Which card?'),
  income: t('What comes in? Such as salary'),
};

const FREQUENCIES: Record<Frequency, string> = {
  monthly: t('Every month'),
  weekly: t('Every week'),
  quarterly: t('Every 3 months'),
  half_yearly: t('Every 6 months'),
  yearly: t('Every year'),
  once: t('Only once'),
};

const REMIND_DAYS = [0, 1, 2, 3, 5, 7, 14, 30];

export function BillsPage() {
  const { features, spaces } = useCurrentUser();
  const { data, error } = useBills('all');
  const month = useToday('all');
  const undo = useUndoBill();
  const [form, setForm] = useState<{ bill?: Bill }>();
  const [opened, setOpened] = useState<string>();
  const [paying, setPaying] = useState<string>();
  const [done, setDone] = useState<{ text: string; undo: BillUndo }>();
  if (!features.bills) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer');
  const daysTo = (bill: Bill) => daysBetween(today(), bill.nextDue!);
  const open = data?.filter(bill => bill.nextDue !== null && bill.kind !== 'income') ?? [];
  const groups: [string, Bill[]][] = [
    [t('Late'), open.filter(bill => daysTo(bill) < 0)],
    [t('In the next 7 days'), open.filter(bill => daysTo(bill) >= 0 && daysTo(bill) <= 7)],
    [t('Later'), open.filter(bill => daysTo(bill) > 7)],
    [t('Expected income'), data?.filter(bill => bill.nextDue !== null && bill.kind === 'income') ?? []],
    [t('Ended'), data?.filter(bill => bill.nextDue === null) ?? []],
  ];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Bills and SIPs')}</h1>
      <section aria-label={t('This month')} className="rounded-card border border-line bg-surface p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-muted">
              {rich('Still to pay until {endOfMonth}', { endOfMonth: formatDay(endOfMonth(today())) })}
            </p>
            {month.data ? (
              month.data.stillDue > 0 ? (
                <RollingAmount value={month.data.stillDue} className="mt-2 block text-hero font-semibold" />
              ) : (
                <p className="mt-1 text-[32px] leading-10 font-semibold">{t('All paid')}</p>
              )
            ) : (
              <div aria-busy={!month.error} aria-label={t('Loading')} className="skeleton mt-2 h-10 w-40" />
            )}
            <p className="mt-2 text-small text-muted">
              {t('Card payments are not counted, what you bought already is.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canAdd && (
              <Button look="main" onClick={() => setForm({})}>
                <Plus size={16} />
                {t('Add')}
              </Button>
            )}
          </div>
        </div>
      </section>
      {done && (
        <p role="status" className="flex items-center gap-2 text-muted">
          {done.text}
          <button
            className="font-semibold text-accent underline underline-offset-4"
            disabled={undo.isPending}
            onClick={() => undo.mutate(done.undo, { onSuccess: () => setDone(undefined) })}
          >
            {t('Undo')}
          </button>
        </p>
      )}
      <Problem error={error ?? month.error ?? undo.error} />
      {!data && !error && <Skeleton count={5} />}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={CalendarClock} title={t('Never miss a payment')}>
            {canAdd
              ? t('Add rent, electricity, a SIP or an EMI. You get a reminder before each one.')
              : t('An owner or editor can add payments to this space.')}
          </Message>
        </div>
      )}
      {groups.some(([, bills]) => bills.length > 0) && (
        <Columns>
          {[groups.slice(0, 2), groups.slice(2)]
            .filter(half => half.some(([, bills]) => bills.length > 0))
            .map((half, index) => (
              <Column key={index}>
                {half.map(
                  ([title, bills]) =>
                    bills.length > 0 && (
                      <section key={title} aria-label={title}>
                        <h2
                          className={`px-1 pb-1.5 text-small font-semibold ${title === t('Late') ? 'text-loss' : 'text-muted'}`}
                        >
                          {title}
                        </h2>
                        <ul className="divide-y divide-line rounded-card border border-line bg-surface">
                          {bills.map(bill => (
                            <li key={bill.id}>
                              <BillRow bill={bill} onOpen={() => setOpened(bill.id)} onPay={() => setPaying(bill.id)} />
                            </li>
                          ))}
                        </ul>
                      </section>
                    )
                )}
              </Column>
            ))}
        </Columns>
      )}

      <PayDialog
        billId={paying}
        onClose={() => setPaying(undefined)}
        onPaid={(bill, dueDate) =>
          setDone({
            text: t('Marked {name} as {word}.', {
              name: bill.name,
              word: bill.kind === 'income' ? t('received') : t('paid'),
            }),
            undo: { id: bill.id, dueDate },
          })
        }
      />
      <DetailsDialog
        bill={data?.find(bill => bill.id === opened)}
        onClose={() => setOpened(undefined)}
        onEdit={bill => {
          setOpened(undefined);
          setForm({ bill });
        }}
        onDone={result => {
          setOpened(undefined);
          setDone(result);
        }}
      />
      <Dialog
        title={form?.bill ? t('Change {name}', { name: form.bill.name }) : t('Add bill, SIP or income')}
        open={form !== undefined}
        onOpenChange={() => setForm(undefined)}
      >
        <BillForm bill={form?.bill} onDone={() => setForm(undefined)} />
      </Dialog>
    </div>
  );
}

const isTransfer = (kind: BillKind) => kind === 'sip' || kind === 'card';
const route = (bill: Bill) =>
  isTransfer(bill.kind)
    ? t('{account} to {target}', { account: bill.account, target: bill.target })
    : `${categoryTitle(bill.target)}, ${bill.account}`;

function BillRow({ bill, onOpen, onPay }: { bill: Bill; onOpen: () => void; onPay: () => void }) {
  const kind = kindOf(bill.kind);
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={onOpen}>
        <IconTile icon={kind.icon} tint={kind.tint} />
        <span className="min-w-0">
          <span className="block truncate font-semibold hover:underline">{bill.name}</span>
          <span className="block text-small text-muted md:truncate">
            {bill.nextDue ? <DueText dueDate={bill.nextDue} /> : t('Ended')}
            <span className="max-md:hidden">
              , {lower(FREQUENCIES[bill.frequency])}, {route(bill)}
            </span>
            <SharedMark spaceId={bill.spaceId} />
          </span>
        </span>
      </button>
      <Amount value={bill.amount} format={bill.kind === 'income' ? 'signed' : 'plain'} className="font-semibold" />
      {bill.canEdit && bill.nextDue && (
        <Button
          small
          onClick={onPay}
          aria-label={t('Mark {name} as {word}', {
            name: bill.name,
            word: bill.kind === 'income' ? t('received') : t('paid'),
          })}
        >
          <Check size={14} />
          {bill.kind === 'income' ? t('Received') : t('Paid')}
        </Button>
      )}
    </div>
  );
}

interface DetailsDialogProps {
  bill: Bill | undefined;
  onClose: () => void;
  onEdit: (bill: Bill) => void;
  onDone: (result: { text: string; undo: BillUndo } | undefined) => void;
}

function DetailsDialog({ bill, ...props }: DetailsDialogProps) {
  const shown = useLastOpened(bill);
  if (!shown) return null;
  return (
    <Dialog title={shown.name} open={bill !== undefined} onOpenChange={props.onClose}>
      <Details key={shown.id} bill={shown} {...props} />
    </Dialog>
  );
}

function Details({ bill, onEdit, onDone }: Omit<DetailsDialogProps, 'bill'> & { bill: Bill }) {
  const skip = useSkipPayment(bill.id);
  const remove = useRemoveBill();
  const undo = useUndoBill();
  const busy = skip.isPending || remove.isPending || undo.isPending;
  const { nextDue, last } = bill;
  const link = (id: string, name: string) => (
    <AccountLink id={id} className="[&:is(a)]:text-accent">
      {name}
    </AccountLink>
  );
  const facts: [string, ReactNode][] = [
    [t('Kind'), kindOf(bill.kind).label],
    [t('Next payment'), nextDue ? formatFullDay(nextDue) : t('Ended')],
    [t('Repeats'), FREQUENCIES[bill.frequency]],
    ...(bill.endDate ? [[t('Until'), formatFullDay(bill.endDate)] as [string, ReactNode]] : []),
    [bill.kind === 'income' ? t('Into') : t('From'), link(bill.accountId, bill.account)],
    isTransfer(bill.kind) ? [t('To'), link(bill.targetId, bill.target)] : [t('Category'), categoryTitle(bill.target)],
    [t('Space'), spaceTitle(bill.spaceName)],
    [t('Reminds'), bill.responsible ?? t('Every owner of the space')],
    ...(last
      ? [
          [last.status === 'paid' ? t('Last paid for') : t('Last skipped'), formatFullDay(last.dueDate)] as [
            string,
            ReactNode,
          ],
        ]
      : []),
  ];
  return (
    <>
      <p className="text-title font-semibold">
        <Amount value={bill.amount} />
      </p>
      <dl className="mt-3 divide-y divide-line">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Problem error={skip.error ?? remove.error ?? undo.error} />
      {bill.canEdit && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => onEdit(bill)}>
            {t('Change')}
          </Button>
          {nextDue && (
            <Button
              disabled={busy}
              onClick={() =>
                skip.mutate(nextDue, {
                  onSuccess: () =>
                    onDone({
                      text: t('Skipped {name} for {nextDue}.', { name: bill.name, nextDue: formatFullDay(nextDue) }),
                      undo: { id: bill.id, dueDate: nextDue },
                    }),
                })
              }
            >
              {t('Skip next')}
            </Button>
          )}
          {last && (
            <Button
              disabled={busy}
              onClick={() =>
                undo.mutate({ id: bill.id, dueDate: last.dueDate }, { onSuccess: () => onDone(undefined) })
              }
            >
              {t('Undo last')}
            </Button>
          )}
          <Button
            className="text-loss"
            disabled={busy}
            onClick={() =>
              remove.mutate(bill.id, {
                onSuccess: () =>
                  onDone({ text: t('Removed {name}.', { name: bill.name }), undo: { id: bill.id, removed: true } }),
              })
            }
          >
            {t('Remove')}
          </Button>
        </div>
      )}
    </>
  );
}

interface BillFormProps {
  bill?: Bill;
  /** A new one for the payment of this card. */
  card?: Account;
  /** What is known of a new one, such as the EMI of a loan. */
  start?: { kind: BillKind; spaceId: string; name?: string; amount?: number; targetId?: string };
  onDone: () => void;
}

export function BillForm({ bill, card, start, onDone }: BillFormProps) {
  const me = useCurrentUser();
  const accounts = useAccounts('all');
  const save = useSaveBill(bill?.id);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? (card ? 'card' : (start?.kind ?? 'bill')));
  const [amountText, setAmountText] = useState(
    typed(bill?.amount ?? (card && card.balance < 0 ? -card.balance : start?.amount))
  );
  const [accountId, setAccountId] = useState(bill?.accountId);
  const [targetId, setTargetId] = useState(bill?.targetId ?? card?.id ?? start?.targetId ?? '');
  const [category, setCategory] = useState(bill && !isTransfer(bill.kind) ? bill.target : 'Bills');
  const [frequency, setFrequency] = useState<Frequency>(bill?.frequency ?? 'monthly');
  const [nextDue, setNextDue] = useState(bill?.nextDue ?? today());
  const [remind, setRemind] = useState(bill?.remindDaysBefore ?? 3);
  const [problem, setProblem] = useState<string>();

  // An existing bill stays in its space.
  const payable =
    accounts.data?.filter(
      item =>
        item.canEdit &&
        !item.foreign &&
        item.holds !== 'split' &&
        item.kind !== 'loan' &&
        (kind !== 'income' || item.kind !== 'card') &&
        // Nobody pays bills out of their funds.
        (item.kind !== 'investment' || item.id === bill?.accountId) &&
        (!bill || item.spaceId === bill.spaceId) &&
        // A card is paid from an account of its own space, and rarely from another card.
        (!card || (item.spaceId === card.spaceId && item.kind !== 'card')) &&
        (!start || item.spaceId === start.spaceId)
    ) ?? [];
  const account = payable.find(item => item.id === accountId) ?? payable[0];
  const into = kind === 'sip' ? 'investment' : 'card';
  const targets =
    accounts.data?.filter(
      item =>
        item.canEdit &&
        !item.foreign &&
        item.spaceId === account?.spaceId &&
        item.kind === into &&
        item.id !== account.id
    ) ?? [];
  const target = targets.find(item => item.id === targetId) ?? targets[0];
  // A SIP needs no account first. Its funds come later, with the statement.
  const makesTarget = kind === 'sip' && !target;
  const noTarget = kind === 'card' && !target;
  const categories = useCategories(account?.spaceId);
  const members = useMembers(account?.spaceId);

  if (!accounts.data) return <Skeleton plain count={3} />;
  if (payable.length === 0) {
    return (
      <p className="text-muted">
        {rich('Add a bank account, card or cash first. Every payment is made from one. {link}', {
          link: (
            <Link to="/accounts" className="font-semibold text-accent underline underline-offset-4">
              {t('Go to Accounts')}
            </Link>
          ),
        })}
      </p>
    );
  }
  // The form stays in place while these load for another space, so nothing typed is lost.
  const ready = categories.data !== undefined && members.data !== undefined;
  const people = members.data ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '');
    const amount = parseMoney(amountText);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    if (!account || !ready) return;
    setProblem(undefined);
    save.mutate(
      {
        name: text('name'),
        kind,
        amount,
        accountId: account.id,
        ...(isTransfer(kind)
          ? { toAccountId: target?.id, toNewAccount: makesTarget ? t('Mutual funds') : undefined }
          : { category }),
        frequency,
        nextDue,
        endDate: text('endDate') || null,
        remindDaysBefore: remind,
        responsibleId: people.length === 1 ? me.id : text('responsible') || null,
      },
      { onSuccess: onDone }
    );
  };

  const remindText =
    remind === 0
      ? t('Reminder on the day')
      : t('Reminder {remind} {word} before', { remind, word: remind === 1 ? t('day') : t('days') });
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {!card && !start && (
        <TileChoice
          legend={t('What is it?')}
          tiles={KINDS}
          value={kind}
          onChange={next => {
            // Spending and income have different categories.
            if ((next === 'income') !== (kind === 'income')) setCategory(next === 'income' ? 'Salary' : 'Bills');
            setKind(next);
          }}
        />
      )}
      <div className="flex flex-col gap-1">
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          label={t('Usual amount in rupees')}
          caption={t('How much is it usually?')}
        />
        <LineInput
          name="name"
          hint={NAME_HINTS[kind]}
          maxLength={100}
          defaultValue={bill?.name ?? (card && t('{name} bill', { name: card.name })) ?? start?.name}
        />
      </div>
      <DayField
        label={kind === 'income' ? t('When is it next?') : t('Next payment')}
        value={nextDue}
        onChange={setNextDue}
        quick={TODAY_OR_TOMORROW()}
      />
      <TextChips
        legend={t('How often?')}
        value={frequency}
        onChange={setFrequency}
        options={(Object.keys(FREQUENCIES) as Frequency[]).map(value => ({ value, label: FREQUENCIES[value] }))}
      />
      <AccountSelect
        label={kind === 'income' ? t('Comes into') : t('Paid from')}
        accounts={payable}
        value={account?.id ?? ''}
        onChange={setAccountId}
      />
      {isTransfer(kind) &&
        (noTarget ? (
          <p role="status" className="rounded-control bg-hover px-3 py-2">
            {rich('{word} Add one to the same space first. {link}', {
              word: t('A card payment goes to a credit card.'),
              link: (
                <Link to="/accounts" className="font-semibold text-accent underline underline-offset-4">
                  {t('Go to Accounts')}
                </Link>
              ),
            })}
          </p>
        ) : makesTarget ? (
          <p className="text-muted">{t('It counts under Mutual funds. Import your CAS later to see each fund.')}</p>
        ) : (
          <AccountSelect
            label={kind === 'sip' ? t('Goes into') : t('Pays off')}
            accounts={targets}
            value={target?.id ?? ''}
            onChange={setTargetId}
          />
        ))}
      {!isTransfer(kind) && (
        <CategoryPicker
          kind={kind === 'income' ? 'income' : 'expense'}
          spaceId={account?.spaceId}
          names={kind === 'income' ? categories.data?.income : categories.data?.expense}
          value={category}
          onChange={setCategory}
        />
      )}
      <MoreOptions summary={remindText}>
        <SelectField label={t('Remind me')} value={remind} onChange={event => setRemind(Number(event.target.value))}>
          {REMIND_DAYS.map(days => (
            <option key={days} value={days}>
              {days === 0 ? t('On the day only') : days === 1 ? t('1 day before') : t('{days} days before', { days })}
            </option>
          ))}
        </SelectField>
        {people.length > 1 && (
          <SelectField
            key={`who${account?.spaceId}`}
            label={t('Who gets the reminders')}
            name="responsible"
            defaultValue={bill ? (bill.responsibleId ?? '') : me.id}
          >
            {people.map(member => (
              <option key={member.userId} value={member.userId}>
                {member.name}
              </option>
            ))}
            <option value="">{t('Every owner of the space')}</option>
          </SelectField>
        )}
        {frequency !== 'once' && (
          <DayField
            look="field"
            label={t('Until (optional)')}
            name="endDate"
            optional
            quick={[]}
            defaultValue={bill?.endDate ?? undefined}
          />
        )}
      </MoreOptions>
      <Problem error={problem ?? categories.error ?? members.error ?? save.error} />
      <FormButtons label={bill ? t('Save changes') : t('Add')} busy={save.isPending || !ready || noTarget} />
    </form>
  );
}
