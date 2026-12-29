import type { Asset, AssetInput, AssetKind, AssetValue, Day, LoanKind, Paise } from '@richebutler/contract';
import {
  Banknote,
  Bitcoin,
  BriefcaseBusiness,
  Building2,
  CalendarSync,
  Car,
  Gem,
  Globe,
  GraduationCap,
  HandCoins,
  House,
  Landmark,
  PiggyBank,
  ScrollText,
  Shapes,
  ShieldCheck,
  Trash2,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  useAccounts,
  useAddAsset,
  useAssetValues,
  useCloseAsset,
  useCurrentUser,
  useRemoveAsset,
  useRemoveAssetValue,
  useReopenAsset,
  useSetAssetValue,
  useUpdateAsset,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { daysBetween, formatFullDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { PASSBOOK_KINDS, type PassbookKind, type PassbookValue } from '@/lib/passbook';
import { PassbookFill } from '@/pages/passbook-fill';
import { Amount, Gain } from '@/ui/amount';
import { Button } from '@/ui/button';
import {
  BigAmount,
  DayChips,
  FormButtons,
  IconTile,
  LineInput,
  MoreOptions,
  TileChoice,
  typed,
  type Tile,
} from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { lower, rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

interface KindLook {
  label: string;
  icon: LucideIcon;
  tint: number;
  /** Fits most people, so it is filled in. Empty where there are usually several. */
  name: string;
  example: string;
  canMature?: boolean;
  /** Has a rate that is worth writing down. */
  hasRate?: boolean;
  /** What goes in, or out, every month. */
  monthly?: string;
  /** Who it is with. */
  provider?: string;
}

const CALL = t('What do you call it?');

export const ASSET_KINDS: Record<AssetKind, KindLook> = {
  fd: {
    label: t('Fixed deposit'),
    icon: PiggyBank,
    tint: 2,
    name: '',
    example: t('Which one? Such as SBI deposit'),
    canMature: true,
    hasRate: true,
    provider: t('Bank'),
  },
  rd: {
    label: t('Recurring deposit'),
    icon: CalendarSync,
    tint: 2,
    name: '',
    example: t('Which one? Such as SBI RD'),
    canMature: true,
    hasRate: true,
    monthly: t('You pay in each month'),
    provider: t('Bank'),
  },
  bonds: {
    label: t('Bonds'),
    icon: ScrollText,
    tint: 0,
    name: '',
    example: t('Which one? Such as SGB 2028'),
    canMature: true,
    hasRate: true,
  },
  insurance: {
    label: t('Insurance'),
    icon: ShieldCheck,
    tint: 5,
    name: '',
    example: t('Which policy? Such as LIC'),
    canMature: true,
    provider: t('Insurer'),
  },
  ppf: { label: 'PPF', icon: Landmark, tint: 0, name: 'PPF', example: CALL, canMature: true, hasRate: true },
  epf: { label: 'EPF', icon: BriefcaseBusiness, tint: 5, name: 'EPF', example: CALL, provider: t('Employer') },
  nps: { label: 'NPS', icon: Umbrella, tint: 3, name: 'NPS', example: CALL },
  property: {
    label: t('Real estate'),
    icon: Building2,
    tint: 2,
    name: '',
    example: t('Which one? Such as flat in Pune'),
  },
  gold: { label: t('Gold'), icon: Gem, tint: 4, name: t('Gold'), example: CALL },
  vehicle: { label: t('Vehicle'), icon: Car, tint: 5, name: '', example: t('Which one? Such as Swift') },
  foreign: {
    label: t('US stocks'),
    icon: Globe,
    tint: 3,
    name: t('US stocks'),
    example: CALL,
    provider: t('App or broker'),
  },
  crypto: {
    label: t('Crypto'),
    icon: Bitcoin,
    tint: 2,
    name: t('Crypto'),
    example: CALL,
    provider: t('App or wallet'),
  },
  lent: { label: t('Money lent'), icon: HandCoins, tint: 1, name: '', example: t('To whom?'), canMature: true },
  other: { label: t('Other'), icon: Shapes, tint: 1, name: '', example: t('What is it?'), canMature: true },
  home_loan: loan(t('Home loan'), House, t('Which one? Such as SBI home loan')),
  car_loan: loan(t('Vehicle loan'), Car, t('Which one? Such as car loan')),
  personal_loan: loan(t('Personal loan'), Banknote, t('Which one? Such as HDFC loan')),
  education_loan: loan(t('Education loan'), GraduationCap, t('Which one?')),
  gold_loan: loan(t('Gold loan'), Gem, t('Which one? Such as Muthoot')),
  other_loan: loan(t('Borrowed money'), HandCoins, t('From whom?')),
};

function loan(label: string, icon: LucideIcon, example: string): KindLook {
  return {
    label,
    icon,
    tint: 4,
    name: '',
    example,
    hasRate: true,
    monthly: t('EMI each month'),
    provider: t('Lender'),
  };
}

/** For the middle of a sentence. PPF and US stocks keep their capitals. */
export const kindInText = (kind: AssetKind): string => ASSET_KINDS[kind].label.replace(/^\p{Lu}(?=\p{Ll})/u, lower);

export const isLoan = (kind: AssetKind): kind is LoanKind => kind.endsWith('_loan');

/** How the choices are laid out when adding something. */
export const KIND_GROUPS: { title: string; kinds: AssetKind[] }[] = [
  { title: t('Deposits and safe savings'), kinds: ['fd', 'rd', 'bonds', 'ppf', 'epf', 'nps', 'insurance'] },
  { title: t('Things you own'), kinds: ['property', 'gold', 'vehicle'] },
  { title: t('Everything else'), kinds: ['foreign', 'crypto', 'lent', 'other'] },
];
export const LOAN_KINDS: LoanKind[] = [
  'home_loan',
  'car_loan',
  'personal_loan',
  'education_loan',
  'gold_loan',
  'other_loan',
];

const read = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

/** Reads an optional amount. `wrong` is set when something was typed that is not an amount. */
function readAmount(form: FormData, name: string): { amount: Paise | null; wrong: boolean } {
  const text = read(form, name);
  const amount = text ? parseMoney(text) : null;
  return { amount, wrong: text !== '' && (amount === null || amount < 0) };
}

const OWNED_KINDS = KIND_GROUPS.flatMap(group => group.kinds);

const tilesOf = (kinds: AssetKind[]): Tile<AssetKind>[] =>
  kinds.map(value => ({
    value,
    label: ASSET_KINDS[value].label,
    icon: ASSET_KINDS[value].icon,
    tint: ASSET_KINDS[value].tint,
  }));

export function AssetRow({ item, onOpen }: { item: Asset; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover">
      <IconTile icon={ASSET_KINDS[item.kind].icon} tint={ASSET_KINDS[item.kind].tint} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold md:truncate">{item.name}</span>
        <span className="block text-small text-muted">
          {ASSET_KINDS[item.kind].label}
          {item.provider && `, ${item.provider}`}
          {item.holder && `, ${item.holder}`}
          {item.closedOn
            ? t(', closed on {closedOn}', { closedOn: formatFullDay(item.closedOn) })
            : t(', valued on {valueDate}', { valueDate: formatFullDay(item.valueDate) })}
        </span>
        {!item.closedOn && isLoan(item.kind) && <LoanPace item={item} />}
        {!item.closedOn && !isLoan(item.kind) && item.maturesOn && (
          <Maturity day={item.maturesOn} value={item.maturityValue} />
        )}
      </span>
      {!item.closedOn && (
        <span className="shrink-0 text-right">
          <Amount value={item.value} format="total" className="block font-semibold" />
          {!isLoan(item.kind) && (
            <span className="block text-small">
              <Gain gain={item.gain} invested={item.invested} />
            </span>
          )}
        </span>
      )}
    </button>
  );
}

/** What a loan still takes. Worked out from its rate and EMI. */
export function LoanPace({ item }: { item: Asset }) {
  if (!item.monthly) return null;
  return (
    <span className="block text-small text-muted">
      {rich('{amount} a month', { amount: <Amount value={item.monthly} /> })}
      {item.monthsLeft !== null && t(', about {monthsLeft} left', { monthsLeft: describeMonths(item.monthsLeft) })}
    </span>
  );
}

export function describeMonths(months: number): string {
  const [years, rest] = [Math.floor(months / 12), months % 12];
  const parts = [
    years > 0 && (years === 1 ? t('1 year') : t('{years} years', { years })),
    rest > 0 && (rest === 1 ? t('1 month') : t('{rest} months', { rest })),
  ];
  return parts.filter(Boolean).join(` ${t('and')} `);
}

function Maturity({ day, value }: { day: Day; value: Paise | null }) {
  const days = daysBetween(today(), day);
  return (
    <span className={`block text-small ${days <= 7 ? 'font-semibold text-due' : 'text-muted'}`}>
      {days < 0 ? t('Matured on') : t('Matures on')} {formatFullDay(day)}
      {value !== null && <>{rich(', for {amount}', { amount: <Amount value={value} /> })}</>}
    </span>
  );
}

/** What is worth knowing about this kind, and nothing that does not fit it. */
function KindFields({ kind, item }: { kind: AssetKind; item?: Asset }) {
  const look = ASSET_KINDS[kind];
  const rate = item?.rate == null ? '' : String(item.rate / 100);
  return (
    <div className="grid grid-cols-2 gap-3 empty:hidden">
      {look.monthly && (
        <Field
          label={look.monthly}
          name="monthly"
          inputMode="decimal"
          autoComplete="off"
          placeholder="₹"
          defaultValue={typed(item?.monthly)}
        />
      )}
      {look.hasRate && (
        <Field
          label={t('Interest, % a year')}
          name="rate"
          inputMode="decimal"
          autoComplete="off"
          placeholder="8.5"
          defaultValue={rate}
        />
      )}
      {look.canMature && (
        <>
          <Field
            label={kind === 'lent' ? t('Due back on') : t('Matures on')}
            name="maturesOn"
            type="date"
            defaultValue={item?.maturesOn ?? ''}
          />
          <Field
            label={t('Pays out')}
            name="maturityValue"
            inputMode="decimal"
            autoComplete="off"
            placeholder="₹"
            defaultValue={typed(item?.maturityValue)}
          />
        </>
      )}
      {look.provider && (
        <Field
          label={look.provider}
          name="provider"
          maxLength={80}
          autoComplete="off"
          defaultValue={item?.provider ?? ''}
        />
      )}
    </div>
  );
}

const isPassbook = (kind: AssetKind): kind is PassbookKind => (PASSBOOK_KINDS as readonly string[]).includes(kind);

function InvestedField({ invested }: { invested?: Paise | null }) {
  return (
    <Field
      label={t('You put in so far')}
      name="invested"
      inputMode="decimal"
      autoComplete="off"
      defaultValue={typed(invested)}
      placeholder="₹"
      hint={t('To see what you gained. Leave it empty if you do not know.')}
    />
  );
}

function readValue(worth: string, day: Day, form: FormData): AssetValue | string {
  const value = parseMoney(worth);
  const invested = readAmount(form, 'invested');
  if (value === null || value < 0 || invested.wrong) return t('Enter amounts as numbers, such as 1,25,000.');
  return { date: day, value, invested: invested.amount };
}

function readDetails(form: FormData, kind: AssetKind) {
  const [maturityValue, monthly] = [readAmount(form, 'maturityValue'), readAmount(form, 'monthly')];
  if (maturityValue.wrong || monthly.wrong) return t('Enter amounts as numbers, such as 1,25,000.');
  const rateText = read(form, 'rate').replace('%', '');
  const rate = rateText ? Math.round(Number(rateText) * 100) : null;
  if (rate !== null && !(rate >= 0 && rate <= 10_000)) return t('Enter the interest as a number, such as 8.5.');
  return {
    kind,
    maturesOn: read(form, 'maturesOn') || null,
    maturityValue: maturityValue.amount,
    monthly: monthly.amount,
    rate,
    provider: read(form, 'provider') || null,
  };
}

export function AddAssetForm({ kind, onDone, onBack }: { kind: AssetKind; onDone: () => void; onBack: () => void }) {
  const { spaces } = useCurrentUser();
  const chosenSpace = useChosenSpace();
  const accounts = useAccounts('all');
  const add = useAddAsset();
  const [worth, setWorth] = useState('');
  const [day, setDay] = useState(today());
  const [accountId, setAccountId] = useState('');
  const [filled, setFilled] = useState<PassbookValue>();
  const [problem, setProblem] = useState<string>();
  const fill = (found: PassbookValue) => {
    setWorth(typed(found.value));
    setDay(found.day);
    setFilled(found);
  };
  const look = ASSET_KINDS[kind];
  const owed = isLoan(kind);
  const editable = spaces.filter(item => item.role !== 'viewer');
  const free = owed
    ? []
    : (accounts.data?.filter(item => item.canEdit && item.kind === 'investment' && !item.holds) ?? []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [value, details] = [readValue(worth, day, form), readDetails(form, kind)];
    if (typeof value === 'string') return setProblem(value);
    if (typeof details === 'string') return setProblem(details);
    setProblem(undefined);
    const target: AssetInput['target'] = accountId
      ? { accountId }
      : { spaceId: read(form, 'space'), name: read(form, 'name'), holder: read(form, 'holder') || null };
    add.mutate({ target, ...details, ...value }, { onSuccess: onDone });
  };

  const form = (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <BigAmount
          value={worth}
          onChange={setWorth}
          label={owed ? t('Still owed, in rupees') : t('Worth, in rupees')}
          caption={owed ? t('How much do you still owe?') : t('What is it worth today?')}
        />
        {!accountId && <LineInput name="name" hint={look.example} maxLength={80} defaultValue={look.name} />}
      </div>
      {!owed && <InvestedField key={filled?.value} invested={filled?.invested} />}
      <KindFields kind={kind} />
      {free.length > 0 && (
        <SelectField
          label={t('Did you already make an account for it?')}
          value={accountId}
          onChange={event => setAccountId(event.target.value)}
          hint={t('Choose it, so it is not counted twice.')}
        >
          <option value="">{t('No, make a new one')}</option>
          {free.map(item => (
            <option key={item.id} value={item.id}>
              {item.name} ({spaceTitle(item.spaceName)})
            </option>
          ))}
        </SelectField>
      )}
      <MoreOptions summary={editable.length > 1 ? t('Family, holder, another day') : t('Holder, another day')}>
        {!accountId && (
          <>
            <SelectField
              label={t('Space')}
              name="space"
              defaultValue={editable.some(item => item.id === chosenSpace) ? chosenSpace : editable[0]?.id}
              hint={t('Everyone in a shared space sees it.')}
            >
              {editable.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <Field
              label={t('Holder')}
              name="holder"
              maxLength={80}
              autoComplete="off"
              hint={t('Whose it is, such as Papa. They do not need a login.')}
            />
          </>
        )}
        <DayChips legend={owed ? t('Owed on') : t('Worth this on')} value={day} onChange={setDay} max={today()} />
      </MoreOptions>
      <Problem error={problem ?? accounts.error ?? add.error} />
      <FormButtons
        label={t('Add {kindInText}', { kindInText: kindInText(kind) })}
        busy={add.isPending || !accounts.data}
        onCancel={onBack}
      />
    </form>
  );
  return (
    <>
      {isPassbook(kind) && <PassbookFill kind={kind} onRead={fill} />}
      {form}
    </>
  );
}

type View = 'history' | 'value' | 'details' | 'close';

export function AssetDetail({ item, onGone }: { item: Asset; onGone: () => void }) {
  const [view, setView] = useState<View>('history');
  const back = () => setView('history');
  if (view === 'value') return <ValueForm item={item} onDone={back} />;
  if (view === 'details') return <DetailsForm item={item} onDone={back} onGone={onGone} />;
  if (view === 'close') return <CloseForm item={item} onDone={back} />;
  return <AssetHistory item={item} onView={setView} />;
}

function AssetHistory({ item, onView }: { item: Asset; onView: (view: View) => void }) {
  const { data, error } = useAssetValues(item.accountId);
  const remove = useRemoveAssetValue(item.accountId);
  const reopen = useReopenAsset();
  return (
    <>
      {item.moved !== 0 && !item.closedOn && (
        <p className="mb-2 text-small text-muted">
          {rich('Includes {amount} moved since {valueDate}.', {
            amount: <Amount value={item.moved} format="signed" />,
            valueDate: formatFullDay(item.valueDate),
          })}
        </p>
      )}
      {item.canEdit && (
        <div className="mb-2 flex flex-wrap gap-2">
          {item.closedOn ? (
            <Button disabled={reopen.isPending} onClick={() => reopen.mutate(item.accountId)}>
              {t('Undo closing')}
            </Button>
          ) : (
            <>
              <Button look="main" onClick={() => onView('value')}>
                {isLoan(item.kind) ? t('Update what you owe') : t('Update value')}
              </Button>
              <Button onClick={() => onView('details')}>{t('Change')}</Button>
              <Button onClick={() => onView('close')}>
                {isLoan(item.kind) ? t('Mark as paid off') : t('Mark as closed')}
              </Button>
            </>
          )}
        </div>
      )}
      <Problem error={error ?? remove.error ?? reopen.error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-24 rounded-card" />}
      <ul className="divide-y divide-line">
        {data?.map(entry => (
          <li key={entry.date} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">{formatFullDay(entry.date)}</span>
            <span className="shrink-0 text-right">
              <Amount value={entry.value} className="block font-semibold" />
              {entry.invested !== null && (
                <span className="block text-small text-muted">
                  {rich('{amount} put in', { amount: <Amount value={entry.invested} /> })}
                </span>
              )}
            </span>
            {item.canEdit && !item.closedOn && data.length > 1 && (
              <Button
                small
                icon
                look="quiet"
                aria-label={t('Remove value of {date}', { date: formatFullDay(entry.date) })}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(t('Remove this value?'))) remove.mutate(entry.date);
                }}
              >
                <Trash2 size={14} />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function ValueForm({ item, onDone }: { item: Asset; onDone: () => void }) {
  const save = useSetAssetValue(item.accountId);
  const owed = isLoan(item.kind);
  const [worth, setWorth] = useState('');
  const [day, setDay] = useState(today());
  const [filled, setFilled] = useState<PassbookValue>();
  const [problem, setProblem] = useState<string>();
  const fill = (found: PassbookValue) => {
    setWorth(typed(found.value));
    setDay(found.day);
    setFilled(found);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = readValue(worth, day, new FormData(event.currentTarget));
    if (typeof value === 'string') return setProblem(value);
    setProblem(undefined);
    save.mutate(value, { onSuccess: onDone });
  };
  const form = (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <BigAmount
        value={worth}
        onChange={setWorth}
        label={owed ? t('Still owed, in rupees') : t('Worth, in rupees')}
        caption={owed ? t('How much do you still owe?') : t('What is it worth now?')}
      />
      <DayChips legend={t('On which day')} value={day} onChange={setDay} max={today()} />
      {!owed && <InvestedField key={filled?.value} invested={filled?.invested ?? item.invested} />}
      <Problem error={problem ?? save.error} />
      <FormButtons label={t('Save value')} busy={save.isPending} onCancel={onDone} />
    </form>
  );
  return (
    <>
      {isPassbook(item.kind) && <PassbookFill kind={item.kind} onRead={fill} />}
      {form}
    </>
  );
}

function DetailsForm({ item, onDone, onGone }: { item: Asset; onDone: () => void; onGone: () => void }) {
  const save = useUpdateAsset(item.accountId);
  const remove = useRemoveAsset();
  const [kind, setKind] = useState(item.kind);
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const details = readDetails(new FormData(event.currentTarget), kind);
    if (typeof details === 'string') return setProblem(details);
    setProblem(undefined);
    save.mutate(details, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TileChoice
        legend={t('What is it?')}
        tiles={tilesOf(isLoan(item.kind) ? LOAN_KINDS : OWNED_KINDS)}
        value={kind}
        onChange={setKind}
      />
      <KindFields key={kind} kind={kind} item={item} />
      <Problem error={problem ?? save.error ?? remove.error} />
      <FormButtons label={t('Save changes')} busy={save.isPending} onCancel={onDone} />
      <div className="border-t border-line pt-4">
        <Button
          disabled={remove.isPending}
          onClick={() => {
            if (
              window.confirm(
                t('Remove the kind, dates and all values of {name}? Its account stays.', { name: item.name })
              )
            ) {
              remove.mutate(item.accountId, { onSuccess: onGone });
            }
          }}
        >
          {t('Remove from investments')}
        </Button>
        <p className="mt-1 text-small text-muted">
          {t(
            'For something added by mistake. The account stays under Accounts, with the balance it started with and what was moved since.'
          )}
        </p>
      </div>
    </form>
  );
}

function CloseForm({ item, onDone }: { item: Asset; onDone: () => void }) {
  const accounts = useAccounts(item.spaceId);
  const close = useCloseAsset(item.accountId);
  const owed = isLoan(item.kind);
  const [amountText, setAmountText] = useState(typed(owed ? Math.abs(item.value) : (item.maturityValue ?? item.value)));
  const [day, setDay] = useState(today());
  const [toAccountId, setToAccountId] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const targets =
    accounts.data?.filter(
      account =>
        account.canEdit &&
        account.id !== item.accountId &&
        account.holds !== 'split' &&
        account.kind !== 'loan' &&
        !account.foreign
    ) ?? [];
  const chosen = toAccountId ?? targets.find(account => account.kind === 'bank')?.id ?? '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(amountText);
    if (chosen && (!amount || amount < 0)) {
      return setProblem(t('Enter what you got back as a number, such as 1,25,000.'));
    }
    setProblem(undefined);
    const payout = chosen ? { toAccountId: chosen, amount: amount! } : null;
    close.mutate({ date: day, payout }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {chosen && (
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          label={owed ? t('Paid, in rupees') : t('Received, in rupees')}
          caption={owed ? t('Your last payment') : t('You got back')}
        />
      )}
      <SelectField
        label={owed ? t('Paid from') : t('Money went to')}
        value={chosen}
        disabled={!accounts.data}
        onChange={event => setToAccountId(event.target.value)}
        hint={t('If your bank statement already has this, choose not to record it.')}
      >
        <option value="">{t('Do not record a transfer')}</option>
        {targets.map(account => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      <DayChips value={day} onChange={setDay} max={today()} />
      <Problem error={problem ?? accounts.error ?? close.error} />
      <FormButtons
        label={owed ? t('Paid off') : t('Close {name}', { name: item.name })}
        busy={close.isPending || !accounts.data}
        onCancel={onDone}
      />
      <p className="text-small text-muted">{t('You can undo this.')}</p>
    </form>
  );
}
