import type { Account, DateOrder, StockExtra, TradeMapping, TradePreview } from '@financetracker/contract';
import { CircleCheck, FileUp, Plus, TriangleAlert } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCurrentUser,
  useImportTrades,
  usePastTrades,
  usePreviewTrades,
  useUndoHoldings,
  type TradesInput,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { readFile } from '@/lib/read-file';
import { NotFoundPage } from '@/pages/not-found';
import { PastHoldingImports } from '@/pages/past-holding-imports';
import { EntryForm, NewStockForm } from '@/pages/stock-forms';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const MAX_BYTES = 5_000_000;
const LINK = 'font-semibold text-accent underline underline-offset-4';
const count = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const plural = (number: number, one: string, many: string) => `${count.format(number)} ${number === 1 ? one : many}`;

interface Done {
  id: string;
  stocks: number;
  trades: number;
}

export function TradesPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const past = usePastTrades();
  const chosenSpace = useChosenSpace();
  const preview = usePreviewTrades();
  const [accountId, setAccountId] = useState('');
  const [file, setFile] = useState<TradesInput & { name: string }>();
  /** Stays on screen while a change is being read. */
  const [seen, setSeen] = useState<TradePreview>();
  const [problem, setProblem] = useState<string>();
  const [result, setResult] = useState<Done>();
  const [adding, setAdding] = useState(false);
  if (!features.investments) return <NotFoundPage />;

  const editable =
    accounts.data?.filter(
      item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === 'stock')
    ) ?? [];
  const account =
    editable.find(item => item.id === accountId) ?? editable.find(item => item.spaceId === chosenSpace) ?? editable[0];

  const look = ({ name, ...input }: TradesInput & { name: string }) => {
    setFile({ name, ...input });
    preview.mutate(input, { onSuccess: setSeen });
  };
  const close = () => {
    setFile(undefined);
    setSeen(undefined);
    preview.reset();
  };
  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const picked = input.files?.[0];
    // Lets the same file be picked again after a correction.
    input.value = '';
    if (!picked || !account) return;
    setResult(undefined);
    if (picked.size > MAX_BYTES) return setProblem('This file is larger than 5 MB. Download a shorter period.');
    setProblem(undefined);
    look({ accountId: account.id, name: picked.name, text: await readFile(picked), extras: [] });
  };

  return (
    <div className="flex max-w-6xl flex-col gap-3 pb-4">
      <div>
        <h1 className="text-title font-bold">Import trades</h1>
        <p className="mt-1 max-w-prose text-muted">
          Download your equity tradebook or order history from your broker as CSV, from your first trade until today.
          The file itself is not kept.
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      <Problem error={accounts.error} />
      {accounts.data && !account && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={FileUp}
            title="Add an investment account first"
            action={
              <Link to="/accounts" className={LINK}>
                Go to Accounts
              </Link>
            }
          >
            Use one account for each demat account. Its balance then shows what the shares are worth.
          </Message>
        </div>
      )}
      {account && !file && (
        <Section title="Choose the account and file">
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            <div className="w-full max-w-96">
              <SelectField
                label="Investment account"
                value={account.id}
                onChange={event => setAccountId(event.target.value)}
                hint="From now on, its balance shows what the shares in it are worth. Mutual funds need another account."
              >
                {editable.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.spaceName})
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3 font-semibold text-on-accent transition-opacity focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:opacity-90">
                <FileUp size={16} aria-hidden="true" />
                Choose CSV file
                <input
                  type="file"
                  accept=".csv,.txt,.tsv,text/csv,text/plain"
                  className="sr-only"
                  onChange={event => void openFile(event)}
                />
              </label>
              <Button onClick={() => setAdding(true)}>
                <Plus size={16} />
                Add a stock by hand
              </Button>
            </div>
            <Problem error={problem} />
          </div>
        </Section>
      )}
      {account && file && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 truncate">
              <strong>{file.name}</strong> into{' '}
              <strong>{editable.find(item => item.id === file.accountId)?.name}</strong>
            </p>
            <Button onClick={close}>Choose another file</Button>
          </div>
          <Problem error={preview.error} />
          {preview.isPending && !seen && (
            <div aria-busy="true" aria-label="Reading the file" className="skeleton h-60 rounded-card" />
          )}
          {seen && (
            <Review
              file={file}
              preview={seen}
              account={editable.find(item => item.id === file.accountId)}
              isReading={preview.isPending}
              isBroken={preview.isError}
              onChange={change => look({ ...file, ...change })}
              onDone={done => {
                setResult(done);
                close();
              }}
            />
          )}
        </>
      )}
      {!file && <PastHoldingImports title="Past imports" items={past.data} />}
      <Dialog title="Add a stock by hand" open={adding} onOpenChange={setAdding}>
        {account && <NewStockForm accountId={account.id} onDone={() => setAdding(false)} />}
      </Dialog>
    </div>
  );
}

interface ReviewProps {
  file: TradesInput;
  preview: TradePreview;
  account: Account | undefined;
  /** The last change is still being read. */
  isReading: boolean;
  /** The last change could not be read. */
  isBroken: boolean;
  onChange: (change: { mapping?: TradeMapping; extras?: StockExtra[] }) => void;
  onDone: (result: Done) => void;
}

function Review({ file, preview, account, isReading, isBroken, onChange, onDone }: ReviewProps) {
  const run = useImportTrades();
  const [left, setLeft] = useState<string[]>([]);
  const [fixing, setFixing] = useState<string>();
  const ready = preview.stocks.filter(item => !item.problem);
  const stuck = preview.stocks.filter(item => item.problem);
  const keys = ready.map(item => item.key).filter(key => !left.includes(key));
  const mapping = file.mapping ?? preview.mapping;
  const nameOf = (key: string) => preview.stocks.find(item => item.key === key)?.symbol ?? key;

  return (
    <>
      <Columns
        columns={preview.columns}
        mapping={mapping}
        busy={isReading}
        startOpen={preview.stocks.length === 0}
        onChange={next => onChange({ mapping: next })}
      />
      {preview.leftOut > 0 && (
        <p className="text-muted">
          {plural(preview.leftOut, 'row is', 'rows are')} left out: futures, options, cancelled orders, or rows that
          could not be read.
        </p>
      )}
      {stuck.length > 0 && (
        <Section title="Something is missing">
          {stuck.map(item => (
            <div key={item.key} className="flex flex-wrap items-center gap-3 px-4 py-2">
              <TriangleAlert size={16} className="shrink-0 text-due" aria-hidden="true" />
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-semibold">{item.symbol}</p>
                <p className="max-w-prose text-small text-muted">{item.problem}</p>
              </div>
              <Button onClick={() => setFixing(item.key)}>Add what is missing</Button>
            </div>
          ))}
        </Section>
      )}
      {file.extras.length > 0 && (
        <Section title="Added by you">
          {file.extras.map((extra, index) => (
            <div key={index} className="flex items-center justify-between gap-3 px-4 py-2">
              <p>
                <strong>{nameOf(extra.key)}</strong>, {formatFullDay(extra.entry.date)}: {describe(extra)}
              </p>
              <Button small onClick={() => onChange({ extras: file.extras.filter((_, place) => place !== index) })}>
                Remove
              </Button>
            </div>
          ))}
        </Section>
      )}
      {ready.length > 0 && (
        <Section title="Stocks in this file">
          {ready.map(item => (
            <label key={item.key} className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-hover">
              <input
                type="checkbox"
                checked={!left.includes(item.key)}
                onChange={() =>
                  setLeft(before =>
                    before.includes(item.key) ? before.filter(key => key !== item.key) : [...before, item.key]
                  )
                }
                className="size-4 shrink-0 accent-accent"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.symbol}</span>
                <span className="block text-small text-muted">
                  {item.newTrades > 0 ? plural(item.newTrades, 'new trade', 'new trades') : 'nothing new'}
                </span>
              </span>
              <span className="shrink-0 text-muted">
                {item.units > 0 ? plural(item.units / 10_000, 'share', 'shares') : 'Sold'}
              </span>
            </label>
          ))}
        </Section>
      )}
      <Problem error={run.error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          look="main"
          disabled={keys.length === 0 || isReading || isBroken || run.isPending}
          onClick={() =>
            run.mutate(
              { accountId: file.accountId, text: file.text, extras: file.extras, mapping, keys },
              { onSuccess: onDone }
            )
          }
        >
          Import {plural(keys.length, 'stock', 'stocks')}
        </Button>
        <p className="text-muted">
          Nothing is saved yet. After the import, the balance of {account?.name} is the value of its shares.
        </p>
      </div>
      <Dialog
        title={fixing ? `What is missing for ${nameOf(fixing)}?` : ''}
        open={fixing !== undefined}
        onOpenChange={open => !open && setFixing(undefined)}
      >
        {fixing && (
          <EntryForm
            types={['split', 'bonus', 'buy']}
            onSubmit={entry => {
              onChange({ extras: [...file.extras, { key: fixing, entry }] });
              setFixing(undefined);
            }}
            onCancel={() => setFixing(undefined)}
          />
        )}
      </Dialog>
    </>
  );
}

function describe({ entry }: StockExtra): string {
  if ('from' in entry) {
    const { type, from, to } = entry;
    return type === 'split' ? `${from} became ${to}` : `${to} new for every ${from} held`;
  }
  if ('amount' in entry) return 'dividend';
  return `${entry.type === 'buy' ? 'bought' : 'sold'} ${plural(entry.units / 10_000, 'share', 'shares')}`;
}

interface ColumnsProps {
  columns: string[];
  mapping: TradeMapping;
  busy: boolean;
  startOpen: boolean;
  onChange: (mapping: TradeMapping) => void;
}

function Columns({ columns, mapping, busy, startOpen, onChange }: ColumnsProps) {
  const [open, setOpen] = useState(startOpen);
  const pick = (label: string, field: keyof TradeMapping, optional?: string) => (
    <SelectField
      label={label}
      value={String(mapping[field] ?? '')}
      disabled={busy}
      onChange={event =>
        onChange({ ...mapping, [field]: event.target.value === '' ? null : Number(event.target.value) })
      }
    >
      {optional && <option value="">{optional}</option>}
      {columns.map((name, index) => (
        <option key={index} value={index}>
          {name || `Column ${index + 1}`}
        </option>
      ))}
    </SelectField>
  );
  return (
    <details
      open={open}
      onToggle={event => setOpen(event.currentTarget.open)}
      className="rounded-card border border-line bg-surface"
    >
      <summary className="cursor-pointer px-4 py-3 font-semibold">
        Columns
        <span className="ml-2 font-normal text-muted">Open this if stocks, dates or prices look wrong.</span>
      </summary>
      <div className="grid gap-3 border-t border-line px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        {pick('Date', 'date')}
        <SelectField
          label="How dates are written"
          value={mapping.dateOrder}
          disabled={busy}
          onChange={event => onChange({ ...mapping, dateOrder: event.target.value as DateOrder })}
        >
          <option value="dmy">Day first, 25/12/2026</option>
          <option value="mdy">Month first, 12/25/2026</option>
          <option value="ymd">Year first, 2026-12-25</option>
        </SelectField>
        {pick('Stock', 'symbol')}
        {pick('ISIN', 'isin', 'None')}
        {pick('Buy or sell', 'side', 'Sales are negative')}
        {pick('Quantity', 'quantity')}
        {pick('Price of one', 'price', 'None')}
        {pick('Total', 'amount', 'None')}
        {pick('Charges', 'charges', 'None')}
        {pick('Trade number', 'tradeId', 'None')}
      </div>
    </details>
  );
}

function Result({ result, onUndone }: { result: Done; onUndone: () => void }) {
  const undo = useUndoHoldings();
  return (
    <div role="status" className="rounded-card border border-line bg-surface">
      <Message
        icon={CircleCheck}
        title={`Imported ${plural(result.stocks, 'stock', 'stocks')}`}
        action={
          <span className="flex items-center gap-4">
            <Link to="/investments" className={LINK}>
              See investments
            </Link>
            <button
              className={LINK}
              disabled={undo.isPending}
              onClick={() => undo.mutate(result.id, { onSuccess: onUndone })}
            >
              Undo import
            </button>
          </span>
        }
      >
        {result.trades > 0
          ? `${plural(result.trades, 'trade was', 'trades were')} added. Trades you already had were not added again.`
          : 'You already had every trade in this file.'}
      </Message>
      {undo.error && (
        <div className="px-4 pb-4">
          <Problem error={undo.error} />
        </div>
      )}
    </div>
  );
}
