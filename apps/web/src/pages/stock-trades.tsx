import type { Account, DateOrder, StockExtra, TradeMapping, TradePreview } from '@richebutler/contract';
import { CircleCheck, FileUp, Plus, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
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
import { formatFullDay } from '@/lib/date';
import { openTable, TABLE_FILES } from '@/lib/open-table';
import { PickFile } from '@/pages/file-parts';
import { KeepFile } from '@/pages/kept-files';
import { NotFoundPage } from '@/pages/not-found';
import { PastHoldingImports } from '@/pages/past-holding-imports';
import { EntryForm, NewStockForm } from '@/pages/stock-forms';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

const LINK = 'font-semibold text-accent underline underline-offset-4';
const count = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const plural = (number: number, one: string, many: string) => `${count.format(number)} ${number === 1 ? one : many}`;

interface Done {
  file: File;
  id: string;
  stocks: number;
  trades: number;
}

export function TradesPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const past = usePastTrades();
  const preview = usePreviewTrades();
  const [accountId, setAccountId] = useState('');
  const [file, setFile] = useState<TradesInput & { source: File }>();
  /** Stays on screen while a change is being read. */
  const [seen, setSeen] = useState<TradePreview>();
  const [problem, setProblem] = useState<string>();
  const [result, setResult] = useState<Done>();
  const [adding, setAdding] = useState(false);
  const [reading, setReading] = useState(false);
  if (!features.investments) return <NotFoundPage />;

  const editable =
    accounts.data?.filter(
      item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === 'stock')
    ) ?? [];
  const account = editable.find(item => item.id === accountId) ?? editable[0];

  const look = ({ source, ...input }: TradesInput & { source: File }) => {
    setFile({ source, ...input });
    preview.mutate(input, { onSuccess: setSeen });
  };
  const close = () => {
    setFile(undefined);
    setSeen(undefined);
    preview.reset();
  };
  const openFile = async (picked: File) => {
    if (!account || reading) return;
    setResult(undefined);
    setProblem(undefined);
    setReading(true);
    try {
      const { text } = await openTable(picked);
      look({ accountId: account.id, source: picked, text, extras: [] });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{t('Import trades')}</h1>
        <p className="mt-1 max-w-prose text-muted">
          {t(
            'Download your equity tradebook or order history from your broker as CSV or Excel, from your first trade until today. The original file is kept for you after the import.'
          )}
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      <Problem error={accounts.error} />
      {accounts.data && !account && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={FileUp}
            title={t('Add an investment account first')}
            action={
              <Link to="/accounts" className={LINK}>
                {t('Go to Accounts')}
              </Link>
            }
          >
            {t('Use one account for each demat account. Its balance then shows what the shares are worth.')}
          </Message>
        </div>
      )}
      {account && !file && (
        <Section title={t('Choose the account and file')}>
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            <div className="w-full max-w-96">
              <SelectField
                label={t('Investment account')}
                value={account.id}
                onChange={event => setAccountId(event.target.value)}
                hint={t(
                  'From now on, its balance shows what the shares in it are worth. Mutual funds need another account.'
                )}
              >
                {editable.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({spaceTitle(item.spaceName)})
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PickFile
                label={t('Choose file')}
                accept={TABLE_FILES}
                busy={reading}
                onPick={picked => void openFile(picked)}
              />
              <Button onClick={() => setAdding(true)}>
                <Plus size={16} />
                {t('Add a stock by hand')}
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
              {rich('{strong} into {strong2}', {
                strong: <strong>{file.source.name}</strong>,
                strong2: <strong>{editable.find(item => item.id === file.accountId)?.name}</strong>,
              })}
            </p>
            <Button onClick={close}>{t('Choose another file')}</Button>
          </div>
          <Problem error={preview.error} />
          {preview.isPending && !seen && (
            <div aria-busy="true" aria-label={t('Reading the file')} className="skeleton h-60 rounded-card" />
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
                setResult({ ...done, file: file.source });
                close();
              }}
            />
          )}
        </>
      )}
      {!file && <PastHoldingImports title={t('Past imports')} items={past.data} />}
      <Dialog title={t('Add a stock by hand')} open={adding} onOpenChange={setAdding}>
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
  onDone: (result: Omit<Done, 'file'>) => void;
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
          {rich('{plural} left out: futures, options, cancelled orders, or rows that could not be read.', {
            plural: plural(preview.leftOut, t('row is'), t('rows are')),
          })}
        </p>
      )}
      {stuck.length > 0 && (
        <Section title={t('Something is missing')}>
          {stuck.map(item => (
            <div key={item.key} className="flex flex-wrap items-center gap-3 px-4 py-2">
              <TriangleAlert size={16} className="shrink-0 text-due" aria-hidden="true" />
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-semibold">{item.symbol}</p>
                <p className="max-w-prose text-small text-muted">{item.problem}</p>
              </div>
              <Button onClick={() => setFixing(item.key)}>{t('Add what is missing')}</Button>
            </div>
          ))}
        </Section>
      )}
      {file.extras.length > 0 && (
        <Section title={t('Added by you')}>
          {file.extras.map((extra, index) => (
            <div key={index} className="flex items-center justify-between gap-3 px-4 py-2">
              <p>
                <strong>{nameOf(extra.key)}</strong>, {formatFullDay(extra.entry.date)}: {describe(extra)}
              </p>
              <Button small onClick={() => onChange({ extras: file.extras.filter((_, place) => place !== index) })}>
                {t('Remove')}
              </Button>
            </div>
          ))}
        </Section>
      )}
      {ready.length > 0 && (
        <Section title={t('Stocks in this file')}>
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
                  {item.newTrades > 0 ? plural(item.newTrades, t('new trade'), t('new trades')) : t('nothing new')}
                </span>
              </span>
              <span className="shrink-0 text-muted">
                {item.units > 0 ? plural(item.units / 10_000, t('share'), t('shares')) : t('Sold')}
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
          {rich('Import {plural}', { plural: plural(keys.length, t('stock'), t('stocks')) })}
        </Button>
        <p className="text-muted">
          {rich('Nothing is saved yet. After the import, the balance of {name} is the value of its shares.', {
            name: account?.name,
          })}
        </p>
      </div>
      <Dialog
        title={fixing ? t('What is missing for {fixing}?', { fixing: nameOf(fixing) }) : ''}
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
    return type === 'split' ? t('{from} became {to}', { from, to }) : t('{to} new for every {from} held', { to, from });
  }
  if ('amount' in entry) return t('dividend');
  return `${entry.type === 'buy' ? t('bought') : t('sold')} ${plural(entry.units / 10_000, t('share'), t('shares'))}`;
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
          {name || t('Column {index}', { index: index + 1 })}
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
        {t('Columns')}
        <span className="ml-2 font-normal text-muted">{t('Open this if stocks, dates or prices look wrong.')}</span>
      </summary>
      <div className="grid gap-3 border-t border-line px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        {pick(t('Date'), 'date')}
        <SelectField
          label={t('How dates are written')}
          value={mapping.dateOrder}
          disabled={busy}
          onChange={event => onChange({ ...mapping, dateOrder: event.target.value as DateOrder })}
        >
          <option value="dmy">{t('Day first, 25/12/2026')}</option>
          <option value="mdy">{t('Month first, 12/25/2026')}</option>
          <option value="ymd">{t('Year first, 2026-12-25')}</option>
        </SelectField>
        {pick(t('Stock'), 'symbol')}
        {pick('ISIN', 'isin', t('None'))}
        {pick(t('Buy or sell'), 'side', t('Sales are negative'))}
        {pick(t('Quantity'), 'quantity')}
        {pick(t('Price of one'), 'price', t('None'))}
        {pick(t('Total'), 'amount', t('None'))}
        {pick(t('Charges'), 'charges', t('None'))}
        {pick(t('Trade number'), 'tradeId', t('None'))}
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
        title={t('Imported {plural}', { plural: plural(result.stocks, t('stock'), t('stocks')) })}
        action={
          <span className="flex items-center gap-4">
            <Link to="/investments" className={LINK}>
              {t('See investments')}
            </Link>
            <button
              className={LINK}
              disabled={undo.isPending}
              onClick={() => undo.mutate(result.id, { onSuccess: onUndone })}
            >
              {t('Undo import')}
            </button>
          </span>
        }
      >
        {result.trades > 0
          ? t('{plural} added. Trades you already had were not added again.', {
              plural: plural(result.trades, t('trade was'), t('trades were')),
            })
          : t('You already had every trade in this file.')}
      </Message>
      <div className="px-4 pb-4">
        <KeepFile file={result.file} link={{ holdings: result.id }} />
      </div>
      {undo.error && (
        <div className="px-4 pb-4">
          <Problem error={undo.error} />
        </div>
      )}
    </div>
  );
}
