import type {
  Account,
  DateOrder,
  ForeignAmount,
  ImportChoice,
  ImportPreview,
  ImportResult,
  ImportRow,
  Minor,
  ScanPage,
  StatementMapping,
} from '@richebutler/contract';
import { ChevronRight, CircleCheck, FileUp, ReceiptText, Sparkles, TriangleAlert } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCategories,
  useFileReader,
  useImports,
  usePreviewImport,
  useRunImport,
  useUndoImport,
  scanPicture,
  type StatementFile,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay, formatTime, today } from '@/lib/date';
import { openStatement, PasswordNeeded, STATEMENT_FILES } from '@/lib/open-table';
import { isPicture, openForAi } from '@/lib/open-for-ai';
import { NoTransactions } from '@/lib/pdf-statement';
import { useAdd } from '@/layout/add';
import { bareData } from '@/lib/open-receipt';
import { IsReceipt, readScan } from '@/lib/read-scan';
import type { Receipt } from '@/lib/receipt';
import { toCsv } from '@/lib/spreadsheet';
import { AiReading } from '@/pages/ai-reading';
import { PasswordForm, PickFile } from '@/pages/file-parts';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';

export const LINK = 'font-semibold text-accent underline underline-offset-4';
const count = new Intl.NumberFormat('en-IN');
export const rowsText = (number: number) => `${count.format(number)} ${number === 1 ? 'row' : 'rows'}`;

interface OpenFile extends StatementFile {
  name: string;
  /** Days on which the balance printed in a PDF does not fit. */
  doubts: string[];
  /** The file itself, so it can also be read in the other way. */
  source: Picked;
  /** Set when AI read it: how many lines made no sense. */
  byAi?: { leftOut: number };
  /** Set when it was read from a picture. */
  scanned?: { hasBalance: boolean };
}

interface Picked {
  file: File;
  password: string;
}

export function ImportPage() {
  const accounts = useAccounts('all');
  const chosenSpace = useChosenSpace();
  const preview = usePreviewImport();
  const [accountId, setAccountId] = useState('');
  const [file, setFile] = useState<OpenFile>();
  /** Stays on screen while changed columns are being read. */
  const [seen, setSeen] = useState<{ id: string; data: ImportPreview }>();
  const [problem, setProblem] = useState<string>();
  /** A PDF that waits for its password. */
  const [locked, setLocked] = useState<File>();
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<ImportResult>();
  const { reader = null, canScan = false } = useFileReader().data ?? {};
  /** How many pages of a scan were read. */
  const add = useAdd();
  const [receipt, setReceipt] = useState<Receipt>();
  const [scanned, setScanned] = useState<{ done: number; all: number }>();
  /** A PDF that the app could not read by itself. */
  const [failed, setFailed] = useState<Picked>();
  /** A file that waits to be sent to the AI model. */
  const [forAi, setForAi] = useState<Picked>();

  const editable = accounts.data?.filter(item => item.canEdit) ?? [];
  const account =
    editable.find(item => item.id === accountId) ?? editable.find(item => item.spaceId === chosenSpace) ?? editable[0];

  const look = (next: OpenFile) => {
    setFile(next);
    preview.mutate(
      { accountId: next.accountId, text: next.text, mapping: next.mapping },
      { onSuccess: data => setSeen({ id: `${next.name}${performance.now()}`, data }) }
    );
  };
  const close = () => {
    setFile(undefined);
    setSeen(undefined);
    preview.reset();
  };
  const open = async (picked: File, password: string, isCard: boolean) => {
    try {
      if (!isPicture(picked)) return await openStatement(picked, password, isCard);
    } catch (error) {
      if (!(error instanceof NoTransactions) || !canScan) throw error;
      // It may be a scan: a PDF that only holds pictures. One with text would not get better.
      const { pictures } = await openForAi(picked, password);
      if (!pictures) throw error;
      return scan(pictures, isCard);
    }
    return scan((await openForAi(picked, '')).pictures!, isCard);
  };
  /** One page after the other, on the server's own computers. */
  const scan = async (pictures: string[], isCard: boolean) => {
    const pages: ScanPage[] = [];
    try {
      for (const picture of pictures) {
        setScanned({ done: pages.length, all: pictures.length });
        pages.push(await scanPicture(bareData(picture)));
      }
    } finally {
      setScanned(undefined);
    }
    const { table, doubts } = readScan(pages, isCard, today());
    return { text: toCsv(table), doubts, scanned: { hasBalance: table[0]!.includes('Balance') } };
  };
  const openFile = async (picked: File, password = '') => {
    if (!account || reading) return;
    setResult(undefined);
    setProblem(undefined);
    setFailed(undefined);
    setReceipt(undefined);
    if (isPicture(picked) && !canScan) {
      if (reader) return setForAi({ file: picked, password: '' });
      return setProblem('This server cannot read pictures. An admin can add text recognition or AI for that.');
    }
    setReading(true);
    try {
      const opened = await open(picked, password, account.kind === 'card');
      setLocked(undefined);
      look({ accountId: account.id, name: picked.name, source: { file: picked, password }, ...opened });
    } catch (error) {
      if (error instanceof PasswordNeeded) {
        setLocked(picked);
        // Asking for it the first time is no mistake.
        if (!password) return;
      } else {
        setLocked(undefined);
        if (error instanceof IsReceipt) setReceipt(error.receipt);
        else if (isPicture(picked) || /\.pdf$/i.test(picked.name)) setFailed({ file: picked, password });
      }
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="flex max-w-6xl flex-col gap-3 pb-4">
      <div>
        <h1 className="text-title font-bold">Import a statement</h1>
        <p className="mt-1 max-w-prose text-muted">
          Download the statement from your bank or card as CSV, Excel or PDF, and check it here before anything is
          saved.
          {!forAi &&
            ` The file is opened on this device, and only its rows are sent to the server.${canScan ? ' Of a scan or photo, your server gets the picture, and does not keep it.' : ''}`}
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      {accounts.data && !account && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={FileUp}
            title="Add an account first"
            action={
              <Link to="/accounts" className={LINK}>
                Go to Accounts
              </Link>
            }
          >
            Every statement belongs to one account.
          </Message>
        </div>
      )}
      {account && forAi && reader && (
        <AiReading
          {...forAi}
          reader={reader}
          account={account}
          onCancel={() => setForAi(undefined)}
          onRead={read => {
            setForAi(undefined);
            setSeen(undefined);
            look({ accountId: account.id, name: forAi.file.name, source: forAi, ...read });
          }}
        />
      )}
      {account && !file && !forAi && (
        <Section title="Choose the account and file">
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            <div className="w-full max-w-96">
              <SelectField label="Account" value={account.id} onChange={event => setAccountId(event.target.value)}>
                {editable.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.spaceName})
                  </option>
                ))}
              </SelectField>
            </div>
            {locked ? (
              <PasswordForm
                name={locked.name}
                busy={reading}
                error={problem}
                onOpen={password => void openFile(locked, password)}
                onCancel={() => {
                  setLocked(undefined);
                  setProblem(undefined);
                }}
              />
            ) : (
              <>
                <PickFile
                  label="Choose file"
                  accept={reader || canScan ? `${STATEMENT_FILES},image/*` : STATEMENT_FILES}
                  busy={reading}
                  onPick={picked => void openFile(picked)}
                />
                <p className="text-small text-muted">
                  If your bank offers several kinds, take CSV or Excel. A PDF is made for reading, so check its rows
                  with more care.
                  {canScan && ' A scan or a photo of a statement works too: hold it straight, in good light.'}
                </p>
                {scanned && (
                  <p role="status">
                    {scanned.all === 1
                      ? 'Finding the text. This can take a minute.'
                      : `Finding the text on page ${scanned.done + 1} of ${scanned.all}. This can take a few minutes.`}
                  </p>
                )}
                <Problem error={problem} />
                {receipt && (
                  <Button onClick={() => add({ type: 'expense', receipt })}>
                    <ReceiptText size={16} aria-hidden="true" />
                    Add it as an expense
                  </Button>
                )}
                {failed && reader && (
                  <Button onClick={() => setForAi(failed)}>
                    <Sparkles size={16} aria-hidden="true" />
                    Read it with AI
                  </Button>
                )}
              </>
            )}
          </div>
        </Section>
      )}
      {account && file && !forAi && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 truncate">
              <strong>{file.name}</strong> into{' '}
              <strong>{editable.find(item => item.id === file.accountId)?.name}</strong>
            </p>
            <Button onClick={close}>Choose another file</Button>
          </div>
          {file.byAi ? (
            <Notice>
              Read by AI, which can miss or misread a line. Compare the number of rows and some amounts with the file.
              {file.byAi.leftOut > 0 && ` ${rowsText(file.byAi.leftOut)} made no sense and were left out.`}
              {file.doubts.length > 0 &&
                ` Look twice at ${describeDays(file.doubts)}: an amount there is not in the text.`}
            </Notice>
          ) : file.scanned ? (
            <Notice>
              Read from a picture, so names can be misspelled.{' '}
              {file.scanned.hasBalance
                ? file.doubts.length > 0
                  ? `The amounts and the printed balance do not fit on ${describeDays(file.doubts)}. Compare those days first: a row may be missing or misread.`
                  : 'The amounts fit the printed balance. Compare the number of rows with the paper.'
                : 'There is no balance to check it against, so compare every amount.'}
              {reader && (
                <button className={`ml-1 ${LINK}`} onClick={() => setForAi(file.source)}>
                  Read it with AI instead
                </button>
              )}
            </Notice>
          ) : (
            file.doubts.length > 0 && (
              <Notice>
                The amounts and the printed balance do not fit on {describeDays(file.doubts)}. A row may be missing, or
                money in and out may be mixed up. Compare those days with the PDF first.
                {reader && (
                  <button className={`ml-1 ${LINK}`} onClick={() => setForAi(file.source)}>
                    Read it with AI instead
                  </button>
                )}
              </Notice>
            )
          )}
          <Problem error={preview.error} />
          {preview.isPending && !seen && (
            <div aria-busy="true" aria-label="Reading the file" className="skeleton h-60 rounded-card" />
          )}
          {seen && (
            <>
              <Columns
                preview={seen.data}
                mapping={file.mapping ?? seen.data.mapping}
                busy={preview.isPending}
                onChange={mapping => look({ ...file, mapping })}
              />
              <Review
                // A new preview starts with fresh choices.
                key={seen.id}
                file={file}
                busy={preview.isPending || preview.isError}
                account={editable.find(item => item.id === file.accountId)!}
                accounts={editable}
                preview={seen.data}
                onDone={done => {
                  setResult(done);
                  close();
                }}
              />
            </>
          )}
        </>
      )}
      {accounts.data && !file && !locked && !forAi && (
        <Section title="Coming from another app?">
          <Link to="/import/wallet" className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Wallet by BudgetBakers</span>
              <span className="block text-small text-muted">
                Brings in all accounts, categories and transfers from one file.
              </span>
            </span>
            <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
          </Link>
        </Section>
      )}
      {!file && !forAi && <PastImports />}
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3">
      <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
      <span>{children}</span>
    </p>
  );
}

const MOST_DAYS = 5;

function describeDays(days: string[]): string {
  const shown = days.slice(0, MOST_DAYS).map(formatFullDay).join(', ');
  return days.length > MOST_DAYS ? `${shown} and ${days.length - MOST_DAYS} more days` : shown;
}

export function Result({ result, onUndone }: { result: ImportResult; onUndone: () => void }) {
  const undo = useUndoImport();
  return (
    <div role="status" className="rounded-card border border-line bg-surface">
      <Message
        icon={CircleCheck}
        title={`Added ${rowsText(result.added)}`}
        action={
          <span className="flex items-center gap-4">
            <Link to="/transactions" className={LINK}>
              See transactions
            </Link>
            <button
              className={LINK}
              disabled={undo.isPending}
              onClick={() => undo.mutate(result.batchId, { onSuccess: onUndone })}
            >
              Undo import
            </button>
          </span>
        }
      >
        {result.linked > 0
          ? `${rowsText(result.linked)} matched transactions you already had, so they were not added again.`
          : 'You can undo the whole import at any time below.'}
      </Message>
      {undo.error && (
        <div className="px-4 pb-4">
          <Problem error={undo.error} />
        </div>
      )}
    </div>
  );
}

function PastImports() {
  const { data } = useImports();
  const undo = useUndoImport();
  if (!data?.length) return null;
  return (
    <Section title="Past imports">
      {undo.error && (
        <div className="px-4 py-3">
          <Problem error={undo.error} />
        </div>
      )}
      {data.map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{item.fileName}</p>
            <p className="text-small text-muted">
              {rowsText(item.added)} into {item.account ?? 'several accounts'}, {formatTime(item.createdAt)}, by{' '}
              {item.by}
            </p>
          </div>
          {item.canUndo && (
            <Button
              small
              disabled={undo.isPending}
              aria-label={`Undo import of ${item.fileName}`}
              onClick={() => {
                if (window.confirm(`Remove the ${rowsText(item.added)} added from ${item.fileName}?`))
                  undo.mutate(item.id);
              }}
            >
              Undo
            </Button>
          )}
        </div>
      ))}
    </Section>
  );
}

const DATE_ORDERS: { value: DateOrder; label: string }[] = [
  { value: 'dmy', label: 'Day first, 25/12/2026' },
  { value: 'mdy', label: 'Month first, 12/25/2026' },
  { value: 'ymd', label: 'Year first, 2026-12-25' },
];

interface ColumnsProps {
  preview: ImportPreview;
  /** The latest choice, also when the file could not be read with it. */
  mapping: StatementMapping;
  busy: boolean;
  onChange: (mapping: StatementMapping) => void;
}

function Columns({ preview: { columns, rows }, mapping, busy, onChange }: ColumnsProps) {
  const [open, setOpen] = useState(rows.length === 0);
  const isSplit = mapping.amount === null;
  const pick = (label: string, field: keyof StatementMapping, optional = false) => (
    <SelectField
      label={label}
      value={String(mapping[field] ?? '')}
      disabled={busy}
      onChange={event =>
        onChange({ ...mapping, [field]: event.target.value === '' ? null : Number(event.target.value) })
      }
    >
      {optional && <option value="">None</option>}
      {columns.map((name, index) => (
        <option key={index} value={index}>
          {name || `Column ${index + 1}`}
        </option>
      ))}
    </SelectField>
  );
  const setSplit = (split: boolean) => {
    const first = mapping.amount ?? mapping.moneyOut ?? mapping.moneyIn ?? 0;
    onChange({
      ...mapping,
      ...(split
        ? {
            amount: null,
            direction: null,
            spendingIsPositive: false,
            moneyOut: first,
            moneyIn: Math.min(first + 1, columns.length - 1),
          }
        : { amount: first, moneyOut: null, moneyIn: null }),
    });
  };
  return (
    <details
      open={open}
      onToggle={event => setOpen(event.currentTarget.open)}
      className="rounded-card border border-line bg-surface"
    >
      <summary className="cursor-pointer px-4 py-3 font-semibold">
        Columns
        <span className="ml-2 font-normal text-muted">Open this if dates, names or amounts look wrong.</span>
      </summary>
      <div className="grid gap-3 border-t border-line px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        {pick('Date', 'date')}
        <SelectField
          label="How dates are written"
          value={mapping.dateOrder}
          disabled={busy}
          onChange={event => onChange({ ...mapping, dateOrder: event.target.value as DateOrder })}
        >
          {DATE_ORDERS.map(item => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SelectField>
        {pick('Description', 'description')}
        <SelectField
          label="Amounts are in"
          value={isSplit ? 'split' : 'one'}
          disabled={busy}
          onChange={event => setSplit(event.target.value === 'split')}
        >
          <option value="split">Two columns, out and in</option>
          <option value="one">One column</option>
        </SelectField>
        {isSplit ? (
          <>
            {pick('Money out', 'moneyOut', true)}
            {pick('Money in', 'moneyIn', true)}
          </>
        ) : (
          <>
            {pick('Amount', 'amount')}
            {pick('Dr or Cr', 'direction', true)}
            {mapping.direction === null && (
              <SelectField
                label="Spending is written"
                value={mapping.spendingIsPositive ? 'plain' : 'minus'}
                disabled={busy}
                onChange={event => onChange({ ...mapping, spendingIsPositive: event.target.value === 'plain' })}
              >
                <option value="minus">With a minus or Dr</option>
                <option value="plain">Without a sign</option>
              </SelectField>
            )}
          </>
        )}
        {pick('Balance', 'balance', true)}
      </div>
    </details>
  );
}

/** What is chosen in a row's list: `same`, a category as `c:Name`, or an account as `a:id`. */
type Target = string;
interface Choice {
  include: boolean;
  target: Target;
  /** Set once the person chose it, so it is not changed along with similar rows. */
  touched: boolean;
}

const SHOWN = 50;
const isOpen = (row: ImportRow) => row.status !== 'imported';

interface ReviewProps {
  file: OpenFile;
  /** True while changed columns are being read, so an outdated list is not imported. */
  busy: boolean;
  account: Account;
  accounts: Account[];
  preview: ImportPreview;
  onDone: (result: ImportResult) => void;
}

function Review({ file, busy, account, accounts, preview, onDone }: ReviewProps) {
  const run = useRunImport();
  const categories = useCategories(account.spaceId);
  const [tab, setTab] = useState<'open' | 'imported'>('open');
  const [shown, setShown] = useState(SHOWN);
  const [keepBalance, setKeepBalance] = useState(true);
  const [choices, setChoices] = useState(
    () =>
      new Map<number, Choice>(
        preview.rows.filter(isOpen).map(row => {
          const suggested =
            'category' in row.suggestion ? `c:${row.suggestion.category}` : `a:${row.suggestion.accountId}`;
          return [row.line, { include: true, target: row.similar ? 'same' : suggested, touched: false }];
        })
      )
  );

  const foreignOf = (amount: Minor) => (preview.currency.currency === 'INR' ? null : { ...preview.currency, amount });

  const open = preview.rows.filter(isOpen);
  const imported = preview.rows.length - open.length;
  const visible = tab === 'open' ? open : preview.rows.filter(row => !isOpen(row));
  const included = open.filter(row => choices.get(row.line)!.include);
  const added = included.filter(row => choices.get(row.line)!.target !== 'same');
  const older = added.filter(row => row.beforeBalance);
  const others = accounts.filter(
    item =>
      item.spaceId === account.spaceId &&
      item.id !== account.id &&
      // Between two currencies both amounts are needed, and a statement only has one.
      item.foreign?.currency === account.foreign?.currency
  );

  const setTarget = (row: ImportRow, target: Target) => {
    const next = new Map(choices);
    next.set(row.line, { include: true, target, touched: true });
    // One choice for "Swiggy" is enough for all of them.
    if (target !== 'same') {
      for (const like of open) {
        const current = next.get(like.line)!;
        const isAlike = like.payee === row.payee && like.amount > 0 === row.amount > 0;
        if (isAlike && !current.touched && current.target !== 'same') next.set(like.line, { ...current, target });
      }
    }
    setChoices(next);
  };
  const setInclude = (lines: number[], include: boolean) => {
    const next = new Map(choices);
    for (const line of lines) next.set(line, { ...next.get(line)!, include });
    setChoices(next);
  };

  const submit = () =>
    run.mutate(
      {
        accountId: file.accountId,
        text: file.text,
        mapping: preview.mapping,
        fileName: file.name,
        keepBalance,
        choices: included.map((row): ImportChoice => {
          const { target, touched } = choices.get(row.line)!;
          if (target === 'same') return { line: row.line, action: 'same', transactionId: row.similar!.transactionId };
          const value = target.slice(2);
          return {
            line: row.line,
            action: 'add',
            target: target.startsWith('a:') ? { accountId: value } : { category: value },
            unsure: !row.isSure && !touched,
          };
        }),
      },
      { onSuccess: onDone }
    );

  if (preview.rows.length === 0) {
    return (
      <div className="rounded-card border border-line bg-surface">
        <Message icon={TriangleAlert} title="No transactions found">
          Check the columns above. Each row needs a date and an amount.
        </Message>
      </div>
    );
  }

  const isAllIncluded = included.length === open.length;
  return (
    <>
      <div className="rounded-card border border-line bg-surface">
        <p className="px-4 py-3">
          <strong>{rowsText(open.length)} to check.</strong>{' '}
          <span className="text-muted">
            {imported > 0 && `${rowsText(imported)} came in before and will not be added again. `}
            {preview.leftOut > 0 &&
              `${count.format(preview.leftOut)} ${preview.leftOut === 1 ? 'line' : 'lines'} without a date or amount left out.`}
          </span>
        </p>
        {older.length > 0 && (
          <div className="border-t border-line">
            <SwitchRow
              label="Keep the balance as it is"
              description={`You entered the balance of ${account.name} on ${formatFullDay(preview.balanceDate)}. ${rowsText(older.length)} up to that day ${older.length === 1 ? 'is' : 'are'} already part of it.`}
              checked={keepBalance}
              onChange={setKeepBalance}
            />
          </div>
        )}
        {/* A statement that ends before the balance was entered says nothing about that balance. */}
        {preview.check && preview.check.date >= preview.balanceDate && (
          <BalanceCheck check={preview.check} foreignOf={foreignOf} added={added} keepBalance={keepBalance} />
        )}
      </div>
      {open.length === 0 && (
        <p role="status" className="font-semibold">
          You already have everything in this file.
        </p>
      )}
      {imported > 0 && open.length > 0 && (
        <PillTabs
          label="Show"
          value={tab}
          options={[
            { value: 'open', label: 'To check' },
            { value: 'imported', label: 'Came in before' },
          ]}
          onChange={next => {
            setTab(next);
            setShown(SHOWN);
          }}
        />
      )}
      {visible.length > 0 && (
        <div className="rounded-card border border-line bg-surface">
          {tab === 'open' && (
            <label className="flex min-h-11 items-center gap-3 border-b border-line px-4 font-semibold">
              <input
                type="checkbox"
                checked={isAllIncluded}
                onChange={() =>
                  setInclude(
                    open.map(row => row.line),
                    !isAllIncluded
                  )
                }
                className="size-4 accent-(--accent)"
              />
              All rows
            </label>
          )}
          <ul className="divide-y divide-line">
            {visible.slice(0, shown).map(row => (
              <li key={row.line}>
                <Row
                  row={row}
                  foreign={foreignOf(row.amount)}
                  choice={choices.get(row.line)}
                  categories={categories.data?.[row.amount > 0 ? 'income' : 'expense'] ?? []}
                  accounts={others}
                  onInclude={include => setInclude([row.line], include)}
                  onTarget={target => setTarget(row, target)}
                />
              </li>
            ))}
          </ul>
          {visible.length > shown && (
            <div className="flex items-center justify-between border-t border-line p-3 text-muted">
              {count.format(shown)} of {count.format(visible.length)}
              <Button onClick={() => setShown(shown + SHOWN * 4)}>Show more</Button>
            </div>
          )}
        </div>
      )}
      {open.length > 0 && (
        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page px-4 py-3">
          <Button look="main" disabled={run.isPending || busy || included.length === 0} onClick={submit}>
            {run.isPending ? 'Importing' : `Import ${rowsText(included.length)}`}
          </Button>
          <Problem error={run.error} />
        </div>
      )}
    </>
  );
}

interface BalanceCheckProps {
  check: NonNullable<ImportPreview['check']>;
  foreignOf: (amount: Minor) => ForeignAmount | null;
  added: ImportRow[];
  keepBalance: boolean;
}

/** Compares with the balance the bank printed, which catches missing or doubled rows. */
function BalanceCheck({ check, foreignOf, added, keepBalance }: BalanceCheckProps) {
  // Without keeping the balance, older rows change it on purpose, so there is nothing to compare.
  if (!keepBalance && added.some(row => row.beforeBalance)) return null;
  const app = check.app + added.reduce((sum, row) => sum + (row.beforeBalance ? 0 : row.amount), 0);
  const isSame = app === check.bank;
  return (
    <p className="flex items-start gap-2 border-t border-line px-4 py-3">
      {isSame ? (
        <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gain" />
      ) : (
        <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
      )}
      <span>
        {isSame ? 'Matches your bank: ' : 'Differs from your bank: '}
        on {formatFullDay(check.date)} the statement says{' '}
        <Amount value={check.bank} foreign={foreignOf(check.bank)} format="total" className="font-semibold" />
        {!isSame && (
          <>
            {' '}
            and the app would have{' '}
            <Amount value={app} foreign={foreignOf(app)} format="total" className="font-semibold" />. Some transactions
            may be missing, or the balance you started with was different
          </>
        )}
        .
      </span>
    </p>
  );
}

interface RowProps {
  row: ImportRow;
  foreign: ForeignAmount | null;
  /** Empty for rows that came in before. */
  choice: Choice | undefined;
  categories: string[];
  accounts: Account[];
  onInclude: (include: boolean) => void;
  onTarget: (target: Target) => void;
}

function Row({ row, foreign, choice, categories, accounts, onInclude, onTarget }: RowProps) {
  const needsLook = choice?.include && !row.isSure && !choice.touched && choice.target !== 'same';
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 ${choice && !choice.include ? 'opacity-60' : ''}`}
    >
      {choice && (
        <input
          type="checkbox"
          aria-label={`Import ${row.description}, ${formatFullDay(row.date)}`}
          checked={choice.include}
          onChange={event => onInclude(event.target.checked)}
          className="size-4 shrink-0 accent-(--accent)"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{row.description}</p>
        <p className="truncate text-small text-muted" title={row.bankText}>
          {formatFullDay(row.date)}, {row.bankText}
        </p>
      </div>
      <Amount value={row.amount} foreign={foreign} format="signed" className="font-semibold" />
      {choice && (
        <div className="w-full md:w-60">
          <select
            aria-label={`Category for ${row.description}, ${formatFullDay(row.date)}`}
            value={choice.target}
            onChange={event => onTarget(event.target.value)}
            className={`h-(--control-h) w-full rounded-control border bg-surface px-2 max-md:text-base ${needsLook ? 'border-due' : 'border-field-line'}`}
          >
            {row.similar && (
              <option value="same">
                Same as {row.similar.description}, {formatFullDay(row.similar.date)}
              </option>
            )}
            <optgroup label={row.similar ? 'Add as new' : 'Category'}>
              {categories.map(name => (
                <option key={name} value={`c:${name}`}>
                  {name}
                </option>
              ))}
            </optgroup>
            {accounts.length > 0 && (
              <optgroup label={row.amount > 0 ? 'Moved from' : 'Moved to'}>
                {accounts.map(item => (
                  <option key={item.id} value={`a:${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {needsLook && <p className="mt-0.5 text-small text-due">Not sure. Goes to your review list</p>}
        </div>
      )}
    </div>
  );
}
