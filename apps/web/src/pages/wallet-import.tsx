import type {
  ImportResult,
  WalletAccount,
  WalletCategory,
  WalletCheck,
  WalletChoices,
  WalletFile,
} from '@richebutler/contract';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAccounts, useCategories, useCheckWallet, useCurrentUser, useImportWallet, useReadWallet } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { currencyName, parseMoney, parseRate, typedMoney, typedRate } from '@/lib/money';
import { openTable, TABLE_FILES } from '@/lib/open-table';
import { PickFile } from '@/pages/file-parts';
import { Result, rowsText } from '@/pages/import';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Section } from '@/ui/section';

type NewKind = 'bank' | 'cash' | 'card' | 'other';
const KINDS: { value: NewKind; label: string }[] = [
  { value: 'bank', label: 'Bank account' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Credit card' },
  { value: 'other', label: 'Other' },
];

const count = new Intl.NumberFormat('en-IN');
/** Moved money is two rows in the file, but one transaction. */
const entriesText = (number: number) => `${count.format(number)} ${number === 1 ? 'transaction' : 'transactions'}`;

const NEW = 'new';
const SKIP = 'skip';
/** What was chosen for one account of the file, as it stands in the fields. */
interface AccountDraft {
  /** `new`, `skip`, or the id of an account. */
  to: string;
  name: string;
  kind: NewKind;
  balance: string;
  rate: string;
}

interface OpenFile {
  name: string;
  text: string;
  spaceId: string;
  data: WalletFile;
}

export function WalletImportPage() {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const editable = spaces.filter(item => item.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(editable.find(item => item.id === chosen)?.id ?? editable[0]?.id ?? '');
  const [file, setFile] = useState<OpenFile>();
  const [result, setResult] = useState<ImportResult>();
  const [problem, setProblem] = useState<string>();
  const [opening, setOpening] = useState(false);
  const read = useReadWallet();

  const open = async (picked: File) => {
    setResult(undefined);
    setProblem(undefined);
    setOpening(true);
    try {
      const { text } = await openTable(picked);
      setFile({ name: picked.name, text, spaceId, data: await read.mutateAsync({ spaceId, text }) });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="flex max-w-6xl flex-col gap-3 pb-4">
      <div>
        <Link to="/import" className="inline-flex items-center gap-1 font-semibold text-accent">
          <ArrowLeft size={16} aria-hidden="true" />
          Import
        </Link>
        <h1 className="mt-1 text-title font-bold">Import from Wallet by BudgetBakers</h1>
        <p className="mt-1 max-w-prose text-muted">
          In Wallet, open the list of records and export all of them as CSV or Excel. Here you choose where each account
          and category goes, before anything is saved.
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      {!file && (
        <Section title="Choose the file">
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            {editable.length > 1 && (
              <div className="w-full max-w-96">
                <SelectField
                  label="Space"
                  value={spaceId}
                  hint="Everyone in a shared space sees everything that is imported."
                  onChange={event => setSpaceId(event.target.value)}
                >
                  {editable.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectField>
              </div>
            )}
            <PickFile label="Choose file" accept={TABLE_FILES} busy={opening} onPick={picked => void open(picked)} />
            <Problem error={problem} />
          </div>
        </Section>
      )}
      {file && (
        <Choices
          file={file}
          onCancel={() => setFile(undefined)}
          onDone={done => {
            setResult(done);
            setFile(undefined);
          }}
        />
      )}
    </div>
  );
}

const CARD = /card|credit|visa|master|amex|rupay/i;
const CASH = /cash|wallet|purse/i;

function draftOf(item: WalletAccount, all: WalletAccount[]): AccountDraft {
  const isTwice = all.some(other => other !== item && other.name === item.name);
  const kind = CARD.test(item.name) ? 'card' : CASH.test(item.name) ? 'cash' : 'bank';
  // A card shows what is owed, as a plain number.
  const shown = kind === 'card' ? 0 - item.total : item.total;
  return {
    to: item.suggestion ?? NEW,
    name: isTwice ? `${item.name} ${item.currency}` : item.name,
    kind,
    balance: `${shown < 0 ? '-' : ''}${typedMoney(shown, item.decimals)}`,
    rate: item.rate ? typedRate(item.rate) : '',
  };
}

interface ChoicesProps {
  file: OpenFile;
  onCancel: () => void;
  onDone: (result: ImportResult) => void;
}

function Choices({ file: { name, text, spaceId, data }, onCancel, onDone }: ChoicesProps) {
  const check = useCheckWallet();
  const run = useImportWallet();
  const [accounts, setAccounts] = useState(
    () => new Map(data.accounts.map(item => [item.key, draftOf(item, data.accounts)]))
  );
  const [categories, setCategories] = useState(
    () => new Map(data.categories.map(item => [item.key, item.suggestion ?? item.name]))
  );
  const [problem, setProblem] = useState<string>();
  const [anyway, setAnyway] = useState<number[]>([]);

  /** A changed choice can change which rows are new. */
  const changed = () => {
    check.reset();
    run.reset();
    setAnyway([]);
    setProblem(undefined);
  };

  const collect = (): WalletChoices | string => {
    const picked: WalletChoices['accounts'] = [];
    for (const item of data.accounts) {
      const draft = accounts.get(item.key)!;
      if (draft.to === SKIP) picked.push({ key: item.key, to: null });
      else if (draft.to !== NEW) picked.push({ key: item.key, to: { accountId: draft.to } });
      else {
        const balance = parseMoney(draft.balance || '0', item.decimals);
        if (!draft.name.trim()) return `Enter a name for ${item.name}.`;
        if (balance === null) return `Enter the balance of ${draft.name} as a number, such as 25,000.`;
        const rate = item.currency === 'INR' ? undefined : parseRate(draft.rate);
        if (rate === null) return `Enter how many rupees 1 ${currencyName(item.currency, 1)} is, such as 92.85.`;
        picked.push({
          key: item.key,
          to: {
            create: {
              name: draft.name,
              kind: draft.kind,
              balance: draft.kind === 'card' ? 0 - balance : balance,
              rate,
            },
          },
        });
      }
    }
    if (picked.every(item => item.to === null)) return 'Choose at least one account.';
    return {
      spaceId,
      text,
      accounts: picked,
      categories: [...categories].map(([key, value]) => ({ key, name: value })),
    };
  };
  const withChoices = (act: (choices: WalletChoices) => void) => {
    const choices = collect();
    if (typeof choices === 'string') return setProblem(choices);
    setProblem(undefined);
    act(choices);
  };

  const total = check.data ? check.data.added + anyway.length : 0;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0">
          <strong>{name}</strong>, {rowsText(data.rows)} from {formatFullDay(data.from)} to {formatFullDay(data.to)}
        </p>
        <Button onClick={onCancel}>Choose another file</Button>
      </div>
      {(data.leftOut > 0 || data.labelled > 0) && (
        <p className="text-muted">
          {data.leftOut > 0 && `${rowsText(data.leftOut)} without a usable date or amount left out. `}
          {data.labelled > 0 &&
            `${rowsText(data.labelled)} ${data.labelled === 1 ? 'has' : 'have'} labels. This app has none, so they are not kept.`}
        </p>
      )}
      <Section title="Accounts">
        <ul className="divide-y divide-line">
          {data.accounts.map(item => (
            <li key={item.key}>
              <AccountChoice
                item={item}
                spaceId={spaceId}
                draft={accounts.get(item.key)!}
                onChange={draft => {
                  setAccounts(new Map(accounts).set(item.key, draft));
                  changed();
                }}
              />
            </li>
          ))}
        </ul>
      </Section>
      {data.categories.length > 0 && (
        <CategoryChoices
          items={data.categories}
          spaceId={spaceId}
          chosen={categories}
          onChange={(key, value) => {
            setCategories(new Map(categories).set(key, value));
            changed();
          }}
        />
      )}
      {check.data && <Checked check={check.data} anyway={anyway} onChange={setAnyway} />}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page px-4 py-3">
        {check.data ? (
          <Button
            look="main"
            disabled={run.isPending || total === 0}
            onClick={() =>
              withChoices(choices =>
                run.mutate({ ...choices, fileName: name, addAnyway: anyway }, { onSuccess: onDone })
              )
            }
          >
            {run.isPending ? 'Importing' : `Import ${entriesText(total)}`}
          </Button>
        ) : (
          <Button look="main" disabled={check.isPending} onClick={() => withChoices(choices => check.mutate(choices))}>
            {check.isPending ? 'Looking' : 'Check what is new'}
          </Button>
        )}
        <Problem error={problem ?? check.error ?? run.error} />
      </div>
    </>
  );
}

interface AccountChoiceProps {
  item: WalletAccount;
  spaceId: string;
  draft: AccountDraft;
  onChange: (draft: AccountDraft) => void;
}

function AccountChoice({ item, spaceId, draft, onChange }: AccountChoiceProps) {
  const accounts = useAccounts('all');
  // What funds, shares and shared expenses add up to is worked out from them, so nothing else belongs there.
  const here = (accounts.data ?? []).filter(
    account => account.spaceId === spaceId && !account.holds && (account.foreign?.currency ?? 'INR') === item.currency
  );
  const set = (change: Partial<AccountDraft>) => onChange({ ...draft, ...change });
  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div className="grid items-end gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.name}</p>
          <p className="text-small text-muted">
            {rowsText(item.rows)}
            {item.currency !== 'INR' && `, in ${currencyName(item.currency)}`}
          </p>
        </div>
        <SelectField
          label={`Where ${item.name} goes`}
          value={draft.to}
          onChange={event => set({ to: event.target.value })}
        >
          <option value={NEW}>New account</option>
          {here.length > 0 && (
            <optgroup label="An account you have">
              {here.map(account => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </optgroup>
          )}
          <option value={SKIP}>Leave out</option>
        </SelectField>
      </div>
      {draft.to === NEW && (
        <div className="grid items-start gap-3 rounded-card border border-line p-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Name"
            value={draft.name}
            maxLength={80}
            autoComplete="off"
            onChange={event => set({ name: event.target.value })}
          />
          <SelectField
            label="Kind"
            value={draft.kind}
            onChange={event => {
              const kind = event.target.value as NewKind;
              // What is in an account and what is owed on a card are written the other way round.
              const flips = (kind === 'card') !== (draft.kind === 'card') && parseMoney(draft.balance, item.decimals);
              const balance = draft.balance.startsWith('-') ? draft.balance.slice(1) : `-${draft.balance}`;
              set({ kind, ...(flips && { balance }) });
            }}
          >
            {KINDS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <Field
            label={`${draft.kind === 'card' ? 'Owed on it' : 'Balance'} today, in ${currencyName(item.currency)}`}
            value={draft.balance}
            inputMode="text"
            autoComplete="off"
            hint="All rows added up. Correct it, because Wallet leaves out what the account started with."
            onChange={event => set({ balance: event.target.value })}
          />
          {item.currency !== 'INR' && (
            <Field
              label={`Rupees for 1 ${currencyName(item.currency, 1)}`}
              value={draft.rate}
              inputMode="decimal"
              autoComplete="off"
              onChange={event => set({ rate: event.target.value })}
            />
          )}
        </div>
      )}
    </div>
  );
}

interface CategoryChoicesProps {
  items: WalletCategory[];
  spaceId: string;
  chosen: Map<string, string>;
  onChange: (key: string, name: string) => void;
}

function CategoryChoices({ items, spaceId, chosen, onChange }: CategoryChoicesProps) {
  const { data } = useCategories(spaceId);
  return (
    <Section title="Categories">
      <ul className="divide-y divide-line">
        {items.map(item => {
          const here = data?.[item.kind] ?? [];
          const isThere = here.some(name => name.toLowerCase() === item.name.toLowerCase());
          return (
            <li key={item.key} className="grid items-center gap-x-3 gap-y-2 px-4 py-2 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.isMoved ? 'Moved, without the other side' : item.name}</p>
                <p className="text-small text-muted">
                  {rowsText(item.rows)}, {item.kind === 'income' ? 'received' : 'spent'}
                  {item.isMoved && '. They go to your list to check'}
                </p>
              </div>
              <select
                aria-label={`Category for ${item.name}, ${item.kind === 'income' ? 'received' : 'spent'}`}
                value={chosen.get(item.key)}
                onChange={event => onChange(item.key, event.target.value)}
                className="h-(--control-h) w-full rounded-control border border-field-line bg-surface px-2 max-md:text-base"
              >
                {!isThere && !item.isMoved && <option value={item.name}>New: {item.name}</option>}
                {here.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

const SHOWN = 50;

interface CheckedProps {
  check: WalletCheck;
  anyway: number[];
  onChange: (lines: number[]) => void;
}

function Checked({ check: { added, imported, similar }, anyway, onChange }: CheckedProps) {
  const [shown, setShown] = useState(SHOWN);
  return (
    <Section title="What will happen">
      <p role="status" className="px-4 py-3">
        <strong>{added === 0 ? 'Nothing is new.' : `${entriesText(added)} will be added.`}</strong>{' '}
        <span className="text-muted">
          {imported > 0 && `${entriesText(imported)} came in before. `}
          {similar.length > 0 &&
            `${entriesText(similar.length)} look like something you already have, so they are left out. Tick the ones that are different.`}
        </span>
      </p>
      {similar.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {similar.slice(0, shown).map(item => (
            <li key={item.line}>
              <label className="flex items-center gap-3 px-4 py-2">
                <input
                  type="checkbox"
                  checked={anyway.includes(item.line)}
                  onChange={event =>
                    onChange(event.target.checked ? [...anyway, item.line] : anyway.filter(line => line !== item.line))
                  }
                  className="size-4 shrink-0 accent-(--accent)"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.description}</span>
                  <span className="block text-small text-muted">
                    {formatFullDay(item.date)}, {item.account}. Like {item.like.description},{' '}
                    {formatFullDay(item.like.date)}
                  </span>
                </span>
                <Amount
                  value={item.amount}
                  foreign={
                    item.currency === 'INR'
                      ? null
                      : { currency: item.currency, decimals: item.decimals, amount: item.amount }
                  }
                  format="signed"
                  className="shrink-0 font-semibold"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
      {similar.length > shown && (
        <div className="border-t border-line p-3">
          <Button onClick={() => setShown(shown + SHOWN * 4)}>Show more</Button>
        </div>
      )}
    </Section>
  );
}
