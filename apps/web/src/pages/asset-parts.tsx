import type { Asset, AssetInput, AssetKind, AssetValue, Day, Paise } from '@financetracker/contract';
import { Trash2 } from 'lucide-react';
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
import { Amount, Gain } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';

export const ASSET_KINDS: Record<AssetKind, { label: string; example: string; canMature: boolean }> = {
  fd: { label: 'Fixed deposit', example: 'SBI deposit, March 2027', canMature: true },
  ppf: { label: 'PPF', example: 'PPF', canMature: true },
  epf: { label: 'EPF', example: 'EPF', canMature: false },
  nps: { label: 'NPS', example: 'NPS Tier 1', canMature: false },
  gold: { label: 'Gold', example: 'Gold, 20 g', canMature: false },
  other: { label: 'Something else', example: 'Post office deposit', canMature: true },
};

const toText = (amount: Paise | null) => (amount === null ? '' : String(amount / 100));
const read = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

/** Reads an optional amount. `wrong` is set when something was typed that is not an amount. */
function readAmount(form: FormData, name: string): { amount: Paise | null; wrong: boolean } {
  const text = read(form, name);
  const amount = text ? parseMoney(text) : null;
  return { amount, wrong: text !== '' && (amount === null || amount < 0) };
}

export function AssetRow({ item, onOpen }: { item: Asset; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-4 px-4 py-2 text-left hover:bg-hover">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold md:truncate">{item.name}</span>
        <span className="block text-small text-muted">
          {ASSET_KINDS[item.kind].label}
          {item.holder && `, ${item.holder}`}
          {item.closedOn
            ? `, closed on ${formatFullDay(item.closedOn)}`
            : `, valued on ${formatFullDay(item.valueDate)}`}
        </span>
        {!item.closedOn && item.maturesOn && <Maturity day={item.maturesOn} value={item.maturityValue} />}
      </span>
      {!item.closedOn && (
        <span className="shrink-0 text-right">
          <Amount value={item.value} format="total" className="block font-semibold" />
          <span className="block text-small">
            <Gain gain={item.gain} invested={item.invested} />
          </span>
        </span>
      )}
    </button>
  );
}

function Maturity({ day, value }: { day: Day; value: Paise | null }) {
  const days = daysBetween(today(), day);
  return (
    <span className={`block text-small ${days <= 7 ? 'font-semibold text-due' : 'text-muted'}`}>
      {days < 0 ? 'Matured on' : 'Matures on'} {formatFullDay(day)}
      {value !== null && (
        <>
          , for <Amount value={value} />
        </>
      )}
    </span>
  );
}

/** Kind and maturity, shared by adding and changing. */
function DetailFields({ kind, onKind, item }: { kind: AssetKind; onKind: (kind: AssetKind) => void; item?: Asset }) {
  return (
    <>
      <SelectField label="Kind" value={kind} onChange={event => onKind(event.target.value as AssetKind)}>
        {Object.entries(ASSET_KINDS).map(([value, { label }]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      {ASSET_KINDS[kind].canMature && (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Matures on"
            name="maturesOn"
            type="date"
            defaultValue={item?.maturesOn ?? ''}
            hint="Optional. You get a reminder a week before."
          />
          <Field
            label="Pays out"
            name="maturityValue"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={toText(item?.maturityValue ?? null)}
            hint="Optional, in rupees."
          />
        </div>
      )}
    </>
  );
}

function ValueFields({ invested }: { invested?: Paise | null }) {
  return (
    <>
      <Field label="Value as of" name="date" type="date" required max={today()} defaultValue={today()} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Worth, in rupees" name="value" inputMode="decimal" autoComplete="off" required />
        <Field
          label="Put in so far"
          name="invested"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={toText(invested ?? null)}
          hint="Leave empty if you do not know."
        />
      </div>
    </>
  );
}

function readValue(form: FormData): AssetValue | string {
  const [value, invested] = [readAmount(form, 'value'), readAmount(form, 'invested')];
  if (value.wrong || value.amount === null || invested.wrong) return 'Enter amounts as numbers, such as 1,25,000.';
  return { date: read(form, 'date'), value: value.amount, invested: invested.amount };
}

function readDetails(form: FormData, kind: AssetKind) {
  const maturityValue = readAmount(form, 'maturityValue');
  if (maturityValue.wrong) return 'Enter the amount it pays out as a number, such as 1,25,000.';
  return { kind, maturesOn: read(form, 'maturesOn') || null, maturityValue: maturityValue.amount };
}

export function AddAssetForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const chosenSpace = useChosenSpace();
  const accounts = useAccounts('all');
  const add = useAddAsset();
  const [kind, setKind] = useState<AssetKind>('fd');
  const [accountId, setAccountId] = useState('');
  const [problem, setProblem] = useState<string>();
  const editable = spaces.filter(item => item.role !== 'viewer');
  const free = accounts.data?.filter(item => item.canEdit && item.kind === 'investment' && !item.holds) ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [value, details] = [readValue(form), readDetails(form, kind)];
    if (typeof value === 'string') return setProblem(value);
    if (typeof details === 'string') return setProblem(details);
    setProblem(undefined);
    const target: AssetInput['target'] = accountId
      ? { accountId }
      : { spaceId: read(form, 'space'), name: read(form, 'name'), holder: read(form, 'holder') || null };
    add.mutate({ target, ...details, ...value }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {free.length > 0 && (
        <SelectField
          label="Account"
          value={accountId}
          onChange={event => setAccountId(event.target.value)}
          hint="Choose one you already made for this, so it is not counted twice."
        >
          <option value="">Make a new one</option>
          {free.map(item => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.spaceName})
            </option>
          ))}
        </SelectField>
      )}
      {!accountId && (
        <>
          <Field
            label="Name"
            name="name"
            required
            maxLength={80}
            autoComplete="off"
            placeholder={ASSET_KINDS[kind].example}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Space"
              name="space"
              defaultValue={editable.some(item => item.id === chosenSpace) ? chosenSpace : editable[0]?.id}
            >
              {editable.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <Field label="Holder (optional)" name="holder" maxLength={80} autoComplete="off" />
          </div>
        </>
      )}
      <DetailFields kind={kind} onKind={setKind} />
      <ValueFields />
      <Problem error={problem ?? add.error} />
      <Button type="submit" look="main" disabled={add.isPending}>
        Add
      </Button>
    </form>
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
          Includes <Amount value={item.moved} format="signed" /> moved since {formatFullDay(item.valueDate)}.
        </p>
      )}
      {item.canEdit && (
        <div className="mb-2 flex flex-wrap gap-2">
          {item.closedOn ? (
            <Button disabled={reopen.isPending} onClick={() => reopen.mutate(item.accountId)}>
              Undo closing
            </Button>
          ) : (
            <>
              <Button look="main" onClick={() => onView('value')}>
                Update value
              </Button>
              <Button onClick={() => onView('details')}>Change</Button>
              <Button onClick={() => onView('close')}>Mark as closed</Button>
            </>
          )}
        </div>
      )}
      <Problem error={error ?? remove.error ?? reopen.error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-24 rounded-card" />}
      <ul className="divide-y divide-line">
        {data?.map(entry => (
          <li key={entry.date} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">{formatFullDay(entry.date)}</span>
            <span className="shrink-0 text-right">
              <Amount value={entry.value} className="block font-semibold" />
              {entry.invested !== null && (
                <span className="block text-small text-muted">
                  <Amount value={entry.invested} /> put in
                </span>
              )}
            </span>
            {item.canEdit && !item.closedOn && data.length > 1 && (
              <Button
                small
                icon
                look="quiet"
                aria-label={`Remove value of ${formatFullDay(entry.date)}`}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm('Remove this value?')) remove.mutate(entry.date);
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
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = readValue(new FormData(event.currentTarget));
    if (typeof value === 'string') return setProblem(value);
    setProblem(undefined);
    save.mutate(value, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <ValueFields invested={item.invested} />
      <Problem error={problem ?? save.error} />
      <FormButtons label="Save value" busy={save.isPending} onCancel={onDone} />
    </form>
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
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DetailFields kind={kind} onKind={setKind} item={item} />
      <Problem error={problem ?? save.error ?? remove.error} />
      <FormButtons label="Save changes" busy={save.isPending} onCancel={onDone} />
      <div className="border-t border-line pt-4">
        <Button
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Remove the kind, dates and all values of ${item.name}? Its account stays.`)) {
              remove.mutate(item.accountId, { onSuccess: onGone });
            }
          }}
        >
          Remove from investments
        </Button>
        <p className="mt-1 text-small text-muted">
          For something added by mistake. The account stays under Accounts, with the balance it started with and what
          was moved since.
        </p>
      </div>
    </form>
  );
}

function CloseForm({ item, onDone }: { item: Asset; onDone: () => void }) {
  const accounts = useAccounts(item.spaceId);
  const close = useCloseAsset(item.accountId);
  const [toAccountId, setToAccountId] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const targets = accounts.data?.filter(account => account.canEdit && account.id !== item.accountId) ?? [];
  const chosen = toAccountId ?? targets.find(account => account.kind === 'bank')?.id ?? '';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { amount, wrong } = readAmount(form, 'amount');
    if (chosen && (wrong || !amount)) return setProblem('Enter what you got back as a number, such as 1,25,000.');
    setProblem(undefined);
    const payout = chosen ? { toAccountId: chosen, amount: amount! } : null;
    close.mutate({ date: read(form, 'date'), payout }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">For a deposit that paid out, or gold you sold. You can undo this.</p>
      <Field label="Closed on" name="date" type="date" required max={today()} defaultValue={today()} />
      <SelectField
        label="Money went to"
        value={chosen}
        disabled={!accounts.data}
        onChange={event => setToAccountId(event.target.value)}
      >
        <option value="">Do not record a transfer</option>
        {targets.map(account => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      {chosen && (
        <Field
          label="Received, in rupees"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={toText(item.maturityValue ?? item.value)}
          hint="If your bank statement already has this, choose not to record a transfer."
        />
      )}
      <Problem error={problem ?? accounts.error ?? close.error} />
      <FormButtons label={`Close ${item.name}`} busy={close.isPending || !accounts.data} onCancel={onDone} />
    </form>
  );
}

function FormButtons({ label, busy, onCancel }: { label: string; busy: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" look="main" disabled={busy} className="max-w-full">
        <span className="truncate">{label}</span>
      </Button>
      <Button onClick={onCancel}>Cancel</Button>
    </div>
  );
}
