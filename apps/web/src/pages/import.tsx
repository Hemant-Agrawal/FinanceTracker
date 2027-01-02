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
import { ChevronRight, CircleCheck, ReceiptText, Sparkles, TriangleAlert } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useAccounts,
  useCategories,
  useCurrentUser,
  useFileReader,
  useImports,
  usePreviewImport,
  useRunImport,
  useUndoImport,
  scanPicture,
} from '@/data/api';
import { useRememberPassword } from '@/data/statements';
import { withPassword } from '@/lib/with-password';
import { formatFullDay, formatTime, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { readPdf } from '@/lib/open-pdf';
import { bytesOf, isPdf, openStatement, openTable, PasswordNeeded, STATEMENT_FILES } from '@/lib/open-table';
import { readPassbook, type PassbookKind } from '@/lib/passbook';
import { passFile } from '@/lib/passed-file';
import { openForAi } from '@/lib/open-for-ai';
import { isPicture } from '@/lib/picture';
import { NoTransactions } from '@/lib/pdf-statement';
import { useAdd } from '@/layout/add';
import { bareData } from '@/lib/open-receipt';
import { IsReceipt, readScan } from '@/lib/read-scan';
import type { Receipt } from '@/lib/receipt';
import { toCsv } from '@/lib/spreadsheet';
import { accountFor, passwordLabel, recognise, type Recognised, type StatementKind } from '@/lib/statement-kind';
import { AiReading } from '@/pages/ai-reading';
import { PasswordForm, PickFile } from '@/pages/file-parts';
import { ImportSummary } from '@/pages/import-summary';
import { KeepFile, OriginalButton } from '@/pages/kept-files';
import { AskAccount, statementPlace, type StatementAccount } from '@/pages/statement-account';
import { PassbookDialog } from '@/pages/passbook-dialog';
import type { GivenPassbook } from '@/pages/passbook-fill';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';
import { rich, t } from '@/lib/i18n';
import { spaceTitle, categoryTitle } from '@/lib/wording';

export const LINK = 'font-semibold text-accent underline underline-offset-4';
const count = new Intl.NumberFormat('en-IN');
export const rowsText = (number: number) =>
  number === 1 ? t('1 row') : t('{count} rows', { count: count.format(number) });

interface OpenFile {
  name: string;
  text: string;
  mapping?: StatementMapping;
  into: StatementAccount;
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
  into: StatementAccount;
  /** What the file says about itself, to name a new account after it. */
  found?: Recognised;
}

/** Waits for the person to say which account it is for. */
interface Asking {
  file: File;
  password: string;
  /** Not set when they want another account than the one that was found. */
  found?: Recognised;
}

/** Files that look like statements and that nothing here can read. */
const NOT_READ: Partial<Record<StatementKind, string>> = {
  upstoxFunds: t(
    'This looks like the weekly statement of funds from Upstox, which cannot be read yet. For your shares, import the trades file from Upstox under Investments.'
  ),
  upstoxDemat: t(
    'This looks like the monthly demat statement from Upstox, which cannot be read yet. Import the statement of NSDL or CDSL instead, which has the same shares.'
  ),
};

export function ImportPage() {
  const { features } = useCurrentUser();
  const navigate = useNavigate();
  const rememberPassword = useRememberPassword();
  const accounts = useAccounts('all');
  const preview = usePreviewImport();
  /** Empty to find it from the file. */
  const [accountId, setAccountId] = useState('');
  const [asking, setAsking] = useState<Asking>();
  const [passbook, setPassbook] = useState<GivenPassbook & { kind: PassbookKind }>();
  const [isPassbookSaved, setPassbookSaved] = useState(false);
  const [file, setFile] = useState<OpenFile>();
  /** Stays on screen while changed columns are being read. */
  const [seen, setSeen] = useState<{ id: string; data: ImportPreview }>();
  const [problem, setProblem] = useState<string>();
  /** A PDF that waits for its password. */
  const [locked, setLocked] = useState<File>();
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<{ done: ImportResult; file: File }>();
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
  const chosen = editable.find(item => item.id === accountId);

  const look = (next: OpenFile) => {
    setFile(next);
    preview.mutate(
      { ...statementPlace(next.into), text: next.text, mapping: next.mapping },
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
    return { text: toCsv(table), doubts, scanned: { hasBalance: table[0]!.includes(t('Balance')) } };
  };
  /** Opens a file far enough to see what it is, with a saved password if it needs one. */
  const inspect = async (picked: File, typed: string, remember: boolean) => {
    if (!isPdf(await bytesOf(picked))) {
      const { text } = await openTable(picked);
      return { rows: text.split('\n'), password: '' };
    }
    const { content: rows, password } = await withPassword(one => readPdf(picked, one), typed);
    if (remember)
      rememberPassword.mutate({ label: passwordLabel(recognise(rows, picked.name), picked.name), password });
    return { rows, password };
  };
  /** Takes a file that is not from a bank or card to where it belongs. */
  const passOn = (kind: StatementKind, picked: File, password: string, rows: string[]): boolean => {
    if (kind === 'money') return false;
    if (NOT_READ[kind]) throw new Error(NOT_READ[kind]);
    if (!features.investments) {
      throw new Error(t('This is a statement of investments, and that part of the app is turned off on this server.'));
    }
    if (kind === 'epf' || kind === 'nps') setPassbook({ kind, file: picked, value: readPassbook(rows, kind) });
    else {
      const page = kind === 'cas' ? '/investments/statement' : '/investments/demat';
      void navigate(page, { state: passFile(picked, password) });
    }
    return true;
  };
  const openFile = async (picked: File, typed = '', remember = false, into: StatementAccount | undefined = chosen) => {
    if (reading) return;
    setResult(undefined);
    setProblem(undefined);
    setFailed(undefined);
    setReceipt(undefined);
    setPassbookSaved(false);
    if (isPicture(picked)) {
      // A picture does not say whose it is before it is read.
      into ??= editable.length === 1 ? editable[0] : undefined;
      if (!canScan && !reader) {
        return setProblem(t('This server cannot read pictures. An admin can add text recognition or AI for that.'));
      }
      if (!into) return setAsking({ file: picked, password: '' });
      if (!canScan) return setForAi({ file: picked, password: '', into });
    }
    setReading(true);
    let [password, account] = [typed, into];
    let found: Recognised | undefined;
    try {
      if (!isPicture(picked)) {
        // Upstox names its files, so nobody has to find the password of one that cannot be read anyway.
        const byName = NOT_READ[recognise([], picked.name).kind];
        if (byName) throw new Error(byName);
        const seen = await inspect(picked, typed, remember);
        password = seen.password;
        setLocked(undefined);
        found = recognise(seen.rows, picked.name);
        if (passOn(found.kind, picked, password, seen.rows)) return;
        account ??= accountFor(found, editable) ?? undefined;
        if (!account) return setAsking({ file: picked, password, found });
      }
      const opened = await open(picked, password, account!.kind === 'card');
      const source = { file: picked, password, into: account!, found };
      look({ into: account!, name: picked.name, source, ...opened });
    } catch (error) {
      if (error instanceof PasswordNeeded) {
        setLocked(picked);
        // Asking for it the first time is no mistake.
        if (!typed) return;
      } else {
        setLocked(undefined);
        if (error instanceof IsReceipt) setReceipt(error.receipt);
        else if (account && (isPicture(picked) || /\.pdf$/i.test(picked.name))) {
          setFailed({ file: picked, password, into: account, found });
        }
      }
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{t('Import a statement')}</h1>
        <p className="mt-1 max-w-prose text-muted">
          {t(
            'Download the statement from your bank or card as CSV, Excel or PDF, and check it here before anything is saved.'
          )}
          {!forAi && ` ${t('After the import, the original file is kept on your server, encrypted and only for you.')}`}
          {!forAi && canScan && ` ${t('A scan or photo is read by your server.')}`}
        </p>
      </div>
      {result && <Result result={result.done} file={result.file} onUndone={() => setResult(undefined)} />}
      {isPassbookSaved && (
        <p role="status" className="rounded-card border border-line bg-surface px-4 py-3">
          {t('Saved, with the original file.')}{' '}
          <Link to="/investments" className={LINK}>
            {t('See investments')}
          </Link>
        </p>
      )}
      {passbook && (
        <PassbookDialog
          kind={passbook.kind}
          given={passbook}
          onSaved={() => {
            setPassbook(undefined);
            setPassbookSaved(true);
          }}
          onCancel={() => setPassbook(undefined)}
        />
      )}
      {forAi && reader && (
        <AiReading
          file={forAi.file}
          password={forAi.password}
          reader={reader}
          account={forAi.into}
          onCancel={() => setForAi(undefined)}
          onRead={read => {
            setForAi(undefined);
            setSeen(undefined);
            look({ into: forAi.into, name: forAi.file.name, source: forAi, ...read });
          }}
        />
      )}
      {asking && !forAi && (
        <AskAccount
          fileName={asking.file.name}
          found={asking.found}
          accounts={editable}
          onChoose={account => {
            setAsking(undefined);
            void openFile(asking.file, asking.password, false, account);
          }}
          onCancel={() => setAsking(undefined)}
        />
      )}
      {accounts.data && !file && !forAi && !asking && (
        <Section title={t('Choose the file')}>
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            {editable.length > 0 && (
              <div className="w-full max-w-96">
                <SelectField
                  label={t('Account')}
                  value={chosen?.id ?? ''}
                  onChange={event => setAccountId(event.target.value)}
                >
                  <option value="">{t('Find it from the file')}</option>
                  {editable.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({spaceTitle(item.spaceName)})
                    </option>
                  ))}
                </SelectField>
              </div>
            )}
            {locked ? (
              <PasswordForm
                name={locked.name}
                busy={reading}
                error={problem}
                onOpen={(password, remember) => void openFile(locked, password, remember)}
                onCancel={() => {
                  setLocked(undefined);
                  setProblem(undefined);
                }}
              />
            ) : (
              <>
                <PickFile
                  label={t('Choose file')}
                  accept={reader || canScan ? `${STATEMENT_FILES},image/*` : STATEMENT_FILES}
                  busy={reading}
                  onPick={picked => void openFile(picked)}
                />
                {features.investments && (
                  <p className="text-small text-muted">
                    {t(
                      'Statements of mutual funds (CAS), demat accounts, EPF and NPS can be chosen here too. They open on their own page.'
                    )}
                  </p>
                )}
                <p className="text-small text-muted">
                  {t(
                    'If your bank offers several kinds, take CSV or Excel. A PDF is made for reading, so check its rows with more care.'
                  )}
                  {canScan && t(' A scan or a photo of a statement works too: hold it straight, in good light.')}
                </p>
                {scanned && (
                  <p role="status">
                    {scanned.all === 1
                      ? t('Finding the text. This can take a minute.')
                      : t('Finding the text on page {done} of {all}. This can take a few minutes.', {
                          done: scanned.done + 1,
                          all: scanned.all,
                        })}
                  </p>
                )}
                <Problem error={problem ?? rememberPassword.error} />
                {receipt && (
                  <Button onClick={() => add({ type: 'expense', receipt })}>
                    <ReceiptText size={16} aria-hidden="true" />
                    {t('Add it as an expense')}
                  </Button>
                )}
                {failed && reader && (
                  <Button onClick={() => setForAi(failed)}>
                    <Sparkles size={16} aria-hidden="true" />
                    {t('Read it with AI')}
                  </Button>
                )}
              </>
            )}
          </div>
        </Section>
      )}
      {file && !forAi && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 truncate">
              {rich('{strong} into {strong2}', {
                strong: <strong>{file.name}</strong>,
                strong2: <strong>{file.into.name}</strong>,
              })}
            </p>
            <Button
              onClick={() => {
                setAsking({ file: file.source.file, password: file.source.password, found: file.source.found });
                close();
              }}
            >
              {t('Another account')}
            </Button>
            <Button onClick={close}>{t('Choose another file')}</Button>
          </div>
          {file.byAi ? (
            <Notice>
              {t(
                'Read by AI, which can miss or misread a line. Compare the number of rows and some amounts with the file.'
              )}
              {file.byAi.leftOut > 0 &&
                t(' {rowsText} made no sense and were left out.', { rowsText: rowsText(file.byAi.leftOut) })}
              {file.doubts.length > 0 &&
                t(' Look twice at {doubts}: an amount there is not in the text.', {
                  doubts: describeDays(file.doubts),
                })}
            </Notice>
          ) : file.scanned ? (
            <Notice>
              {rich('Read from a picture, so names can be misspelled. {word}', {
                word: file.scanned.hasBalance
                  ? file.doubts.length > 0
                    ? t(
                        'The amounts and the printed balance do not fit on {doubts}. Compare those days first: a row may be missing or misread.',
                        { doubts: describeDays(file.doubts) }
                      )
                    : t('The amounts fit the printed balance. Compare the number of rows with the paper.')
                  : t('There is no balance to check it against, so compare every amount.'),
              })}
              {reader && (
                <button className={`ml-1 ${LINK}`} onClick={() => setForAi(file.source)}>
                  {t('Read it with AI instead')}
                </button>
              )}
            </Notice>
          ) : (
            file.doubts.length > 0 && (
              <Notice>
                {rich(
                  'The amounts and the printed balance do not fit on {doubts}. A row may be missing, or money in and out may be mixed up. Compare those days with the PDF first.',
                  { doubts: describeDays(file.doubts) }
                )}
                {reader && (
                  <button className={`ml-1 ${LINK}`} onClick={() => setForAi(file.source)}>
                    {t('Read it with AI instead')}
                  </button>
                )}
              </Notice>
            )
          )}
          <Problem error={preview.error} />
          {preview.isPending && !seen && (
            <div aria-busy="true" aria-label={t('Reading the file')} className="skeleton h-60 rounded-card" />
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
                account={file.into}
                accounts={editable}
                preview={seen.data}
                onDone={done => {
                  setResult({ done, file: file.source.file });
                  close();
                }}
              />
            </>
          )}
        </>
      )}
      {accounts.data && !file && !locked && !forAi && !asking && (
        <Section title={t('Coming from another app?')}>
          <Link to="/import/wallet" className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t('Wallet by BudgetBakers')}</span>
              <span className="block text-small text-muted">
                {t('Brings in all accounts, categories and transfers from one file.')}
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
  return days.length > MOST_DAYS
    ? t('{shown} and {count} more days', { shown, count: days.length - MOST_DAYS })
    : shown;
}

interface ResultProps {
  result: ImportResult;
  file: File;
  onUndone: () => void;
}

export function Result({ result, file, onUndone }: ResultProps) {
  const undo = useUndoImport();
  return (
    <div role="status" className="rounded-card border border-line bg-surface">
      <Message
        icon={CircleCheck}
        title={t('Added {rowsText}', { rowsText: rowsText(result.added) })}
        action={
          <span className="flex items-center gap-4">
            <Link to="/transactions" className={LINK}>
              {t('See transactions')}
            </Link>
            <button
              className={LINK}
              disabled={undo.isPending}
              onClick={() => undo.mutate(result.batchId, { onSuccess: onUndone })}
            >
              {t('Undo import')}
            </button>
          </span>
        }
      >
        {result.linked > 0
          ? t('{rowsText} matched transactions you already had, so they were not added again.', {
              rowsText: rowsText(result.linked),
            })
          : t('You can undo the whole import at any time below.')}
      </Message>
      <div className="px-4 pb-4">
        <KeepFile file={file} link={{ import: result.batchId }} />
      </div>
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
    <Section title={t('Past imports')}>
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
              {rich('{rowsText} into {account}, {createdAt}, by {by}', {
                rowsText: rowsText(item.added),
                account: item.account ?? t('several accounts'),
                createdAt: formatTime(item.createdAt),
                by: item.by,
              })}
            </p>
          </div>
          <OriginalButton id={item.fileId} name={item.fileName} />
          {item.canUndo && (
            <Button
              small
              disabled={undo.isPending}
              aria-label={t('Undo import of {fileName}', { fileName: item.fileName })}
              onClick={() => {
                if (
                  window.confirm(
                    t('Remove the {rowsText} added from {fileName}?', {
                      rowsText: rowsText(item.added),
                      fileName: item.fileName,
                    })
                  )
                )
                  undo.mutate(item.id);
              }}
            >
              {t('Undo')}
            </Button>
          )}
        </div>
      ))}
    </Section>
  );
}

const DATE_ORDERS: { value: DateOrder; label: string }[] = [
  { value: 'dmy', label: t('Day first, 25/12/2026') },
  { value: 'mdy', label: t('Month first, 12/25/2026') },
  { value: 'ymd', label: t('Year first, 2026-12-25') },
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
      {optional && <option value="">{t('None')}</option>}
      {columns.map((name, index) => (
        <option key={index} value={index}>
          {name || t('Column {index}', { index: index + 1 })}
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
        {t('Columns')}
        <span className="ml-2 font-normal text-muted">{t('Open this if dates, names or amounts look wrong.')}</span>
      </summary>
      <div className="grid gap-3 border-t border-line px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        {pick(t('Date'), 'date')}
        <SelectField
          label={t('How dates are written')}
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
        {pick(t('Description'), 'description')}
        <SelectField
          label={t('Amounts are in')}
          value={isSplit ? 'split' : 'one'}
          disabled={busy}
          onChange={event => setSplit(event.target.value === 'split')}
        >
          <option value="split">{t('Two columns, out and in')}</option>
          <option value="one">{t('One column')}</option>
        </SelectField>
        {isSplit ? (
          <>
            {pick(t('Money out'), 'moneyOut', true)}
            {pick(t('Money in'), 'moneyIn', true)}
          </>
        ) : (
          <>
            {pick(t('Amount'), 'amount')}
            {pick(t('Dr or Cr'), 'direction', true)}
            {mapping.direction === null && (
              <SelectField
                label={t('Spending is written')}
                value={mapping.spendingIsPositive ? 'plain' : 'minus'}
                disabled={busy}
                onChange={event => onChange({ ...mapping, spendingIsPositive: event.target.value === 'plain' })}
              >
                <option value="minus">{t('With a minus or Dr')}</option>
                <option value="plain">{t('Without a sign')}</option>
              </SelectField>
            )}
          </>
        )}
        {pick(t('Balance'), 'balance', true)}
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
  account: StatementAccount;
  accounts: Account[];
  preview: ImportPreview;
  onDone: (result: ImportResult) => void;
}

function Review({ file, busy, account, accounts, preview, onDone }: ReviewProps) {
  const run = useRunImport();
  const categories = useCategories(account.spaceId);
  const [tab, setTab] = useState<'open' | 'imported'>('open');
  const [shown, setShown] = useState(SHOWN);
  const [isKeeping, setKeeping] = useState(false);
  const [keepBalance, setKeepBalance] = useState(true);
  const [endText, setEndText] = useState('');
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

  const isNew = account.id === null;
  const isCard = account.kind === 'card';
  // The printed balance is taken by itself. Without one, someone can type it, and for a card that is what they owe.
  const asksEnd = isNew && !preview.check;
  const typedEnd = asksEnd && endText.trim() ? parseMoney(endText) : undefined;
  const end = typedEnd ? (isCard ? -typedEnd : typedEnd) : (typedEnd ?? undefined);
  const place = statementPlace(account);

  const submit = () =>
    run.mutate(
      {
        ...place,
        ...(place.newAccount && { newAccount: { ...place.newAccount, balance: end } }),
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
        <Message icon={TriangleAlert} title={t('No transactions found')}>
          {t('Check the columns above. Each row needs a date and an amount.')}
        </Message>
      </div>
    );
  }

  const isAllIncluded = included.length === open.length;
  const now = account.foreign?.amount ?? account.balance;
  // With the balance kept, older rows are already part of it.
  const newEnd = preview.check?.bank ?? end ?? added.reduce((sum, row) => sum + row.amount, 0);
  const lastDay = formatFullDay(
    preview.rows
      .map(row => row.date)
      .toSorted()
      .at(-1)!
  );
  const moved = added.reduce((sum, row) => sum + (keepBalance && row.beforeBalance ? 0 : row.amount), 0);
  return (
    <>
      <ImportSummary
        counts={[
          { label: t('New'), count: added.length },
          { label: t('Already here'), count: imported + included.length - added.length },
          { label: t('Left out'), count: preview.leftOut + open.length - included.length },
        ]}
      />
      <div className="rounded-card border border-line bg-surface">
        <p className="px-4 py-3">
          <strong>{rich('{rowsText} to check.', { rowsText: rowsText(open.length) })}</strong>{' '}
          <span className="text-muted">
            {imported > 0 &&
              t('{rowsText} came in before and will not be added again. ', { rowsText: rowsText(imported) })}
            {preview.leftOut > 0 &&
              t('{format} {word} without a date or amount left out.', {
                format: count.format(preview.leftOut),
                word: preview.leftOut === 1 ? t('line') : t('lines'),
              })}
          </span>
        </p>
        {isNew && (
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3">
            <p>
              {rich('This import also makes a new account, {name}. Its balance will be {amount}.', {
                name: <strong>{account.name}</strong>,
                amount: <Amount value={newEnd} format="total" className="font-semibold" />,
              })}{' '}
              {preview.check &&
                t('That is the balance on the statement, on {date}.', { date: formatFullDay(preview.check.date) })}
            </p>
            {asksEnd && (
              <div className="w-full max-w-96">
                <Field
                  label={
                    isCard
                      ? t('Owed on {date}, if you know it', { date: lastDay })
                      : t('Balance on {date}, if you know it', { date: lastDay })
                  }
                  hint={t(
                    'The statement does not print it. Without it, the account starts at zero before the first row.'
                  )}
                  money
                  value={endText}
                  onChange={event => setEndText(event.target.value)}
                />
                {typedEnd === null && (
                  <Problem error={t('Enter the balance as a number, such as 25,000 or 1,250.50.')} />
                )}
              </div>
            )}
          </div>
        )}
        {!isNew && added.length > 0 && (
          <p className="border-t border-line px-4 py-3">
            {rich('Balance of {name}: {before} now, {after} after the import.', {
              name: account.name,
              before: <Amount value={now} foreign={foreignOf(now)} format="total" className="font-semibold" />,
              after: (
                <Amount value={now + moved} foreign={foreignOf(now + moved)} format="total" className="font-semibold" />
              ),
            })}
          </p>
        )}
        {!isNew && older.length > 0 && (
          <div className="border-t border-line">
            <SwitchRow
              label={t('Keep the balance as it is')}
              description={t(
                'You entered the balance of {name} on {balanceDate}. {rowsText} up to that day {word} already part of it.',
                {
                  name: account.name,
                  balanceDate: formatFullDay(preview.balanceDate),
                  rowsText: rowsText(older.length),
                  word: older.length === 1 ? t('is') : t('are'),
                }
              )}
              checked={keepBalance}
              onChange={setKeepBalance}
            />
          </div>
        )}
        {/* A statement that ends before the balance was entered says nothing about that balance. */}
        {!isNew && preview.check && preview.check.date >= preview.balanceDate && (
          <BalanceCheck check={preview.check} foreignOf={foreignOf} added={added} keepBalance={keepBalance} />
        )}
      </div>
      {open.length === 0 && (
        <div className="flex flex-col items-start gap-3">
          <p role="status" className="font-semibold">
            {t('You already have everything in this file.')}
          </p>
          {/* Such as one from the time when originals were not kept. */}
          {isKeeping ? (
            <KeepFile file={file.source.file} link={{ account: account.id! }} />
          ) : (
            <Button onClick={() => setKeeping(true)}>{t('Keep the original file')}</Button>
          )}
        </div>
      )}
      {imported > 0 && open.length > 0 && (
        <PillTabs
          label={t('Show')}
          value={tab}
          options={[
            { value: 'open', label: t('To check') },
            { value: 'imported', label: t('Came in before') },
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
              {t('All rows')}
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
              {rich('{format} of {format2}', { format: count.format(shown), format2: count.format(visible.length) })}
              <Button onClick={() => setShown(shown + SHOWN * 4)}>{t('Show more')}</Button>
            </div>
          )}
        </div>
      )}
      {open.length > 0 && (
        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page px-4 py-3">
          <Button
            look="main"
            disabled={run.isPending || busy || included.length === 0 || typedEnd === null}
            onClick={submit}
          >
            {run.isPending ? t('Importing') : t('Import {rowsText}', { rowsText: rowsText(included.length) })}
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
        {isSame ? t('Matches your bank: ') : t('Differs from your bank: ')}
        {rich('on {date} the statement says {amount}', {
          date: formatFullDay(check.date),
          amount: (
            <Amount value={check.bank} foreign={foreignOf(check.bank)} format="total" className="font-semibold" />
          ),
        })}
        {!isSame && (
          <>
            {' '}
            {rich(
              'and the app would have {amount}. Some transactions may be missing, or the balance you started with was different',
              { amount: <Amount value={app} foreign={foreignOf(app)} format="total" className="font-semibold" /> }
            )}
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
          aria-label={t('Import {description}, {date}', {
            description: row.description,
            date: formatFullDay(row.date),
          })}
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
            aria-label={t('Category for {description}, {date}', {
              description: row.description,
              date: formatFullDay(row.date),
            })}
            value={choice.target}
            onChange={event => onTarget(event.target.value)}
            className={`h-(--control-h) w-full rounded-control border bg-surface px-2 max-md:text-base ${needsLook ? 'border-due' : 'border-field-line'}`}
          >
            {row.similar && (
              <option value="same">
                {rich('Same as {description}, {date}', {
                  description: row.similar.description,
                  date: formatFullDay(row.similar.date),
                })}
              </option>
            )}
            <optgroup label={row.similar ? t('Add as new') : t('Category')}>
              {categories.map(name => (
                <option key={name} value={`c:${name}`}>
                  {categoryTitle(name)}
                </option>
              ))}
            </optgroup>
            {accounts.length > 0 && (
              <optgroup label={row.amount > 0 ? t('Moved from') : t('Moved to')}>
                {accounts.map(item => (
                  <option key={item.id} value={`a:${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {needsLook && <p className="mt-0.5 text-small text-due">{t('Not sure. Goes to your review list')}</p>}
        </div>
      )}
    </div>
  );
}
