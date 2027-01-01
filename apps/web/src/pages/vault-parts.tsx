import type { Account, CardType, VaultFields, VaultInput, VaultItem, VaultAccess } from '@richebutler/contract';
import { Check, Copy, Eye, EyeOff, History, Share2 } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  useAccounts,
  useContacts,
  useDeleteVault,
  useReveal,
  useSaveVault,
  useShareVault,
  useVaultAccess,
} from '@/data/api';
import { copyText } from '@/lib/copy';
import { formatTime } from '@/lib/date';
import { Avatar } from '@/ui/avatar';
import { Skeleton } from '@/ui/skeleton';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons, LineInput, TextChips } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { rich, t } from '@/lib/i18n';
import { Steps } from '@/ui/steps';

const SHOWN_FOR = 30;

const CARD_TYPES: { value: CardType; label: string }[] = [
  { value: 'debit', label: t('Debit card') },
  { value: 'credit', label: t('Credit card') },
  { value: 'prepaid', label: t('Prepaid or forex') },
];
export const cardTypeLabel = (type: CardType | null) =>
  CARD_TYPES.find(item => item.value === type)?.label ?? t('Card');

const NAMES: Record<keyof VaultFields, string> = {
  number: t('Card number'),
  expiry: t('Valid until'),
  accountNumber: t('Account number'),
  ifsc: 'IFSC',
  branch: t('Branch'),
  customerId: t('Customer ID'),
  upiId: t('UPI ID'),
  holderName: t('Name on it'),
  phone: t('Registered mobile'),
  nominee: t('Nominee'),
  note: t('Note'),
};

/** Looks like the card it stands for, with only its last four digits. */
export function CardFace({ item, linkedTo, onOpen }: { item: VaultItem; linkedTo?: string; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className={`card-face flex aspect-[1.6] w-full max-w-80 flex-col justify-between rounded-card p-4 text-left ${item.cardType === 'credit' ? 'card-face-credit' : ''}`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-section font-semibold">{item.label}</span>
          <span className="block truncate text-small opacity-75">
            {item.isMine
              ? cardTypeLabel(item.cardType)
              : t('{ownerName} shares this with you', { ownerName: item.ownerName })}
          </span>
        </span>
        {item.shares.length > 0 && (
          <Share2 size={16} aria-label={t('Shared with {count}', { count: item.shares.length })} />
        )}
      </span>
      {item.problem ? (
        <span className="text-small">{item.problem}</span>
      ) : (
        <span className="text-section tracking-widest">
          <span aria-hidden="true">•••• •••• •••• </span>
          <span className="sr-only">{t('Ends with')} </span>
          {item.ending}
        </span>
      )}
      <span className="flex items-end justify-between gap-3 text-small">
        <span className="min-w-0 truncate opacity-75">{linkedTo && t('Linked to {linkedTo}', { linkedTo })}</span>
        <span className="shrink-0 font-semibold">{item.network}</span>
      </span>
    </button>
  );
}

/** Opens one entry. Nothing secret is on screen before someone asks for it. */
export function VaultDialog({ item, onClose }: { item: VaultItem | undefined; onClose: () => void }) {
  return (
    <Dialog title={item?.label ?? ''} open={item !== undefined} onOpenChange={next => !next && onClose()}>
      {item && <VaultDetail key={item.id} item={item} onGone={onClose} />}
    </Dialog>
  );
}

type View = 'details' | 'share' | 'access' | { change: VaultFields };

function VaultDetail({ item, onGone }: { item: VaultItem; onGone: () => void }) {
  const [view, setView] = useState<View>('details');
  const step = typeof view === 'object' ? 'change' : view;
  return (
    <Steps step={step} depth={step === 'details' ? 0 : 1}>
      <VaultView item={item} view={view} setView={setView} onGone={onGone} />
    </Steps>
  );
}

interface VaultViewProps {
  item: VaultItem;
  view: View;
  setView: (view: View) => void;
  onGone: () => void;
}

function VaultView({ item, view, setView, onGone }: VaultViewProps) {
  const forEdit = useReveal(item.id);
  const remove = useDeleteVault();
  const back = () => setView('details');
  if (view === 'share') return <ShareForm item={item} onDone={back} />;
  if (view === 'access') return <AccessList item={item} onBack={back} />;
  if (typeof view === 'object') {
    return <VaultForm kind={item.kind} item={item} fields={view.change} accountId={item.accountId} onDone={back} />;
  }
  const log = (
    <button
      onClick={() => setView('access')}
      className="flex items-center gap-3 rounded-card border border-line px-3 py-2.5 text-left hover:bg-hover"
    >
      <History size={18} aria-hidden="true" className="shrink-0 text-accent" />
      <span>
        <span className="block font-semibold">{item.isMine ? t('Who looked') : t('When you looked')}</span>
        <span className="block text-small text-muted">
          {item.isMine
            ? t('Every look is written down for good')
            : t('{ownerName} sees the same record', { ownerName: item.ownerName })}
        </span>
      </span>
    </button>
  );
  return (
    <div className="flex flex-col gap-4">
      {!item.isMine && (
        <p className="flex items-center gap-2 text-muted">
          <Avatar name={item.ownerName} size="small" />
          {rich('{ownerName} shares this with you, and is told each time you look.', { ownerName: item.ownerName })}
        </p>
      )}
      <Reveal item={item} />
      {!item.isMine && log}
      {item.isMine && (
        <>
          <button
            onClick={() => setView('share')}
            className="flex items-center gap-3 rounded-card border border-line px-3 py-2.5 text-left hover:bg-hover"
          >
            <Share2 size={18} aria-hidden="true" className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {item.shares.length === 0
                  ? t('Only you can see this')
                  : t('Shared with {join}', { join: item.shares.map(share => share.name).join(', ') })}
              </span>
              <span className="block text-small text-muted">
                {item.shares.length === 0 ? t('Share it with family or a friend') : t('Change who can see it, or stop')}
              </span>
            </span>
          </button>
          {log}
          <Problem error={forEdit.error ?? remove.error} />
          <div className="flex gap-2">
            <Button
              disabled={forEdit.isPending}
              onClick={() => forEdit.mutate(undefined, { onSuccess: change => setView({ change }) })}
            >
              {t('Change')}
            </Button>
            <Button
              className="text-loss"
              disabled={remove.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    t('Delete the saved details of {label}? This cannot be undone.', { label: item.label })
                  )
                ) {
                  remove.mutate(item.id, { onSuccess: onGone });
                }
              }}
            >
              {t('Delete')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/** Shows everything for half a minute after a tap, then hides it again. */
export function Reveal({ item }: { item: VaultItem }) {
  const reveal = useReveal(item.id);
  const { reset } = reveal;
  const [left, setLeft] = useState(0);
  const isShown = reveal.data !== undefined;

  useEffect(() => {
    if (!isShown) return;
    const end = Date.now() + SHOWN_FOR * 1000;
    const timer = setInterval(() => {
      const seconds = Math.ceil((end - Date.now()) / 1000);
      if (seconds <= 0 || document.hidden) reset();
      else setLeft(seconds);
    }, 500);
    return () => clearInterval(timer);
  }, [isShown, reset]);

  if (item.problem) return <Problem error={item.problem} />;
  if (!reveal.data) {
    const known = [
      item.ending && ([item.kind === 'card' ? t('Card number') : t('Account number'), `•••• ${item.ending}`] as const),
      item.ifsc && (['IFSC', item.ifsc] as const),
      item.branch && ([t('Branch'), item.branch] as const),
    ].filter(row => row !== null && row !== '');
    return (
      <div className="flex flex-col gap-3">
        <dl className="divide-y divide-line">
          {known.map(row => (
            <Row key={row[0]} label={row[0]}>
              {row[1]}
            </Row>
          ))}
        </dl>
        <Problem error={reveal.error} />
        <Button
          look="main"
          disabled={reveal.isPending}
          onClick={() => reveal.mutate(undefined, { onSuccess: () => setLeft(SHOWN_FOR) })}
        >
          <Eye size={16} />
          {t('Show all details')}
        </Button>
      </div>
    );
  }
  const shown = (Object.keys(NAMES) as (keyof VaultFields)[]).filter(name => reveal.data[name]);
  return (
    <div className="flex flex-col gap-3">
      <dl className="divide-y divide-line">
        {shown.map(name => (
          <Row key={name} label={NAMES[name]} copy={name === 'note' ? undefined : reveal.data[name]}>
            {name === 'number' ? reveal.data[name]!.replace(/(.{4})(?=.)/g, '$1 ') : reveal.data[name]}
          </Row>
        ))}
      </dl>
      <Button onClick={reset}>
        <EyeOff size={16} />
        {rich('Hide, or wait {left} seconds', { left })}
      </Button>
    </div>
  );
}

function Row({ label, copy, children }: { label: string; copy?: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-3 py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-right font-medium break-words whitespace-pre-wrap">{children}</dd>
      {copy && (
        <Button
          small
          icon
          look="quiet"
          aria-label={copied ? t('{label} copied', { label }) : t('Copy {label}', { label })}
          onClick={() =>
            void copyText(copy).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            })
          }
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </Button>
      )}
    </div>
  );
}

const CARD_FIELDS: (keyof VaultFields)[] = ['number', 'expiry', 'holderName', 'note'];
const ACCOUNT_FIELDS: (keyof VaultFields)[] = [
  'accountNumber',
  'ifsc',
  'branch',
  'holderName',
  'customerId',
  'upiId',
  'phone',
  'nominee',
  'note',
];
const HINTS: Partial<Record<keyof VaultFields, string>> = {
  number: '1234 5678 9012 3456',
  expiry: '08/29',
  ifsc: 'HDFC0001234',
  upiId: 'name@bank',
};

interface VaultFormProps {
  kind: VaultItem['kind'];
  item?: VaultItem;
  /** What is saved now, when changing. */
  fields?: VaultFields;
  accountId: string | null;
  /** Suggested when adding. */
  label?: string;
  onDone: () => void;
}

export function VaultForm({ kind, item, fields, accountId, label, onDone }: VaultFormProps) {
  const accounts = useAccounts('all');
  const save = useSaveVault(item?.id);
  const [cardType, setCardType] = useState<CardType>(item?.cardType ?? 'debit');
  const isCard = kind === 'card';
  const linkable =
    accounts.data?.filter(
      (account: Account) => ['bank', 'card', 'cash', 'other'].includes(account.kind) && account.holds !== 'split'
    ) ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const names = isCard ? CARD_FIELDS : ACCOUNT_FIELDS;
    const values: VaultFields = Object.fromEntries(names.map(name => [name, String(form.get(name) ?? '')]));
    const base = { label: String(form.get('label')), fields: values };
    const body: VaultInput = isCard
      ? { ...base, kind: 'card', cardType, accountId: String(form.get('account')) || null }
      : { ...base, kind: 'account', accountId };
    save.mutate(body, { onSuccess: onDone });
  };

  const field = (name: keyof VaultFields, text = NAMES[name]) => (
    <Field
      label={text}
      name={name}
      // Browsers must not offer to save any of this.
      autoComplete="off"
      data-1p-ignore
      data-lpignore="true"
      spellCheck={false}
      maxLength={name === 'note' ? 500 : 120}
      required={name === 'number'}
      inputMode={name === 'number' || name === 'accountNumber' || name === 'phone' ? 'numeric' : undefined}
      placeholder={HINTS[name]}
      defaultValue={fields?.[name]}
    />
  );
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {isCard && <TextChips legend={t('Which kind?')} options={CARD_TYPES} value={cardType} onChange={setCardType} />}
      <LineInput
        name="label"
        hint={isCard ? t('Name it, such as HDFC Millennia') : t('Name it, such as HDFC Savings')}
        maxLength={80}
        defaultValue={item?.label ?? label}
      />
      {isCard ? (
        <>
          {field('number')}
          <div className="grid grid-cols-2 gap-3">
            {field('expiry')}
            {field('holderName', t('Name on the card'))}
          </div>
          <SelectField
            key={String(accounts.data !== undefined)}
            label={cardType === 'credit' ? t('Which card account is it?') : t('Which account does it use?')}
            name="account"
            defaultValue={item?.accountId ?? accountId ?? ''}
          >
            <option value="">{t('Not linked')}</option>
            {linkable.map(account => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </SelectField>
          {field('note')}
          <p className="rounded-control bg-hover px-3 py-2 text-small">
            {t(
              'There is no place for the CVV or PIN, and please do not put them in the note. With them, one look would be enough to spend your money.'
            )}
          </p>
        </>
      ) : (
        <>
          {field('accountNumber')}
          <div className="grid grid-cols-2 gap-3">
            {field('ifsc')}
            {field('branch')}
            {field('holderName', t('Name on the account'))}
            {field('customerId')}
            {field('upiId')}
            {field('phone')}
          </div>
          {field('nominee')}
          {field('note')}
          <p className="text-small text-muted">
            {t('Everything is stored encrypted. Please leave out passwords and PINs.')}
          </p>
        </>
      )}
      <Problem error={accounts.error ?? save.error} />
      <FormButtons label={t('Save')} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

const PERIODS = [
  { value: 'day', label: t('For a day'), days: 1 },
  { value: 'week', label: t('For a week'), days: 7 },
  { value: 'always', label: t('Until I stop it'), days: null },
] as const;

function ShareForm({ item, onDone }: { item: VaultItem; onDone: () => void }) {
  const contacts = useContacts();
  const share = useShareVault(item.id);
  const [chosen, setChosen] = useState(() => new Map(item.shares.map(entry => [entry.userId, entry.expiresAt])));
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['value']>('day');

  const toggle = (userId: string) =>
    setChosen(before => {
      const next = new Map(before);
      if (next.delete(userId)) return next;
      const { days } = PERIODS.find(entry => entry.value === period)!;
      return next.set(userId, days === null ? null : new Date(Date.now() + days * 86_400_000).toISOString());
    });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    share.mutate(
      [...chosen].map(([userId, expiresAt]) => ({ userId, expiresAt })),
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TextChips
        legend={t('How long?')}
        options={PERIODS.map(({ value, label }) => ({ value, label }))}
        value={period}
        onChange={setPeriod}
      />
      <fieldset>
        <legend className="mb-1 font-semibold">{t('With whom?')}</legend>
        {contacts.data?.length === 0 && (
          <p className="text-muted">{t('Connect with someone under Family and friends first.')}</p>
        )}
        <div className="divide-y divide-line">
          {contacts.data?.map(person => {
            const until = chosen.get(person.id);
            return (
              <label key={person.id} className="flex cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={chosen.has(person.id)}
                  onChange={() => toggle(person.id)}
                  className="size-4 accent-accent"
                />
                <Avatar name={person.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{person.name}</span>
                  {chosen.has(person.id) && (
                    <span className="block text-small text-muted">
                      {until ? t('Until {until}', { until: formatTime(until) }) : t('Until you stop it')}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="text-small text-muted">
        {t(
          'They see all of it when they tap “Show all details”. You are told each time, and it is written down. Stopping does not take back what they already saw.'
        )}
      </p>
      <Problem error={contacts.error ?? share.error} />
      <FormButtons label={t('Save')} busy={share.isPending || !contacts.data} onCancel={onDone} />
    </form>
  );
}

/** Whole sentences, because in many languages the verb depends on who it is about. Only the owner shares. */
function said({ isMe, who: name, what, person }: VaultAccess): ReactNode {
  const who = <strong>{name}</strong>;
  switch (what) {
    case 'add':
      return isMe ? t('You saved this') : rich('{who} saved this', { who });
    case 'change':
      return isMe ? t('You changed it') : rich('{who} changed it', { who });
    case 'reveal':
      return isMe ? t('You looked at it') : rich('{who} looked at it', { who });
    case 'share':
      return isMe ? rich('You shared it with {person}', { person }) : rich('{who} shared it with you', { who });
    case 'unshare':
      return isMe
        ? rich('You stopped sharing with {person}', { person })
        : rich('{who} stopped sharing with you', { who });
  }
}

function AccessList({ item, onBack }: { item: VaultItem; onBack: () => void }) {
  const { data, error } = useVaultAccess(item.id);
  return (
    <div className="flex flex-col gap-3">
      <Problem error={error} />
      {!data && !error && <Skeleton plain count={3} />}
      <ul className="divide-y divide-line">
        {data?.map((entry, index) => (
          <li key={index} className="flex items-center gap-3 py-2">
            <Avatar name={entry.who} size="small" />
            <span className="min-w-0 flex-1">{said(entry)}</span>
            <span className="shrink-0 text-small text-muted">{formatTime(entry.at)}</span>
          </li>
        ))}
      </ul>
      <Button onClick={onBack}>{t('Back')}</Button>
    </div>
  );
}
