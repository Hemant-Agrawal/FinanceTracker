import type { Account, DematItem, DematStatement } from '@financetracker/contract';
import { CircleCheck, FileUp, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCurrentUser,
  useImportCas,
  useImportDemat,
  usePastTrades,
  usePreviewCas,
  usePreviewDemat,
  useReadDemat,
  useUndoHoldings,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { dematRows, isDemat } from '@/lib/demat-rows';
import { PasswordNeeded, readPdf } from '@/lib/open-pdf';
import { PasswordForm, PickFile } from '@/pages/file-parts';
import { NotFoundPage } from '@/pages/not-found';
import { PastHoldingImports } from '@/pages/past-holding-imports';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const LINK = 'font-semibold text-accent underline underline-offset-4';
const count = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const unitsText = (units: number) => count.format(units / 10_000);
const plural = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

/** The monthly CAS of NSDL or CDSL: what is held on one day, in all demat accounts and folios. */
export function DematPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const past = usePastTrades();
  const read = useReadDemat();
  const [file, setFile] = useState<{ name: string; rows: string[]; statement: DematStatement }>();
  const [locked, setLocked] = useState<File>();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string>();
  if (!features.investments) return <NotFoundPage />;
  const busy = reading || read.isPending;

  const open = async (picked: File, password = '') => {
    if (busy) return;
    setProblem(undefined);
    read.reset();
    setReading(true);
    try {
      const all = await readPdf(picked, password);
      setLocked(undefined);
      if (!isDemat(all)) {
        return setProblem('This is not a CAS from NSDL or CDSL. For one from CAMS or KFintech, use Import a CAS.');
      }
      const rows = dematRows(all);
      read.mutate(rows, { onSuccess: statement => setFile({ name: picked.name, rows, statement }) });
    } catch (error) {
      if (error instanceof PasswordNeeded) {
        setLocked(picked);
        // Asking for it the first time is no mistake.
        if (!password) return;
      } else setLocked(undefined);
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };
  const usable = (holds: 'stock' | 'fund') =>
    accounts.data?.filter(
      item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === holds)
    ) ?? [];

  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <div>
        <h1 className="text-title font-bold">Import a demat CAS</h1>
        <p className="mt-1 max-w-prose text-muted">
          NSDL or CDSL emails this PDF every month. It lists your shares, ETFs, bonds and funds on one day, but not what
          you paid. For gains, also import your trades or the detailed CAS from CAMS.
        </p>
      </div>
      <Problem error={accounts.error} />
      {!file && (
        <Section title="Choose the file">
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            {locked ? (
              <PasswordForm
                name={locked.name}
                busy={busy}
                error={problem}
                onOpen={password => void open(locked, password)}
                onCancel={() => {
                  setLocked(undefined);
                  setProblem(undefined);
                }}
              />
            ) : (
              <>
                <PickFile
                  label="Choose PDF"
                  accept=".pdf,application/pdf"
                  busy={busy}
                  onPick={next => void open(next)}
                />
                <p className="text-small text-muted">
                  The file is opened on this device. The PDF, its password, your PAN, address and full account numbers
                  are not sent to the server.
                </p>
                <Problem error={problem ?? read.error} />
              </>
            )}
          </div>
        </Section>
      )}
      {file && accounts.data && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0">
              What you had on <strong>{formatFullDay(file.statement.date)}</strong>. Import each part into its own
              account.
            </p>
            <Button onClick={() => setFile(undefined)}>Choose another file</Button>
          </div>
          {file.statement.unread.length > 0 && (
            <p role="alert" className="flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3">
              <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
              <span>
                Without a price, or not readable, so left out: {file.statement.unread.join(', ')}. You can add them by
                hand.
              </span>
            </p>
          )}
          {file.statement.demats.map(item => (
            <DematPart
              key={item.ending}
              ending={item.ending}
              rows={file.rows}
              accounts={usable('stock')}
              isOnly={file.statement.demats.length === 1}
            />
          ))}
          {file.statement.folios.count > 0 && <FolioPart rows={file.rows} accounts={usable('fund')} />}
        </>
      )}
      {!file && <PastHoldingImports title="Past imports" items={past.data} />}
    </div>
  );
}

interface PartProps {
  rows: string[];
  accounts: Account[];
}

function useChosenAccount(accounts: Account[], name: string, isOnly: boolean) {
  const space = useChosenSpace();
  const [chosen, setChosen] = useState('');
  // With several parts, a guess could put two demat accounts into one.
  const guess = accounts.find(item => item.spaceId === space) ?? accounts[0];
  const id = chosen || (isOnly && guess ? guess.id : '');
  const field = (
    <SelectField label={name} value={id} onChange={event => setChosen(event.target.value)}>
      <option value="">Choose</option>
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {item.name} ({item.spaceName})
        </option>
      ))}
    </SelectField>
  );
  return { id, field };
}

function NoAccount({ children }: { children: string }) {
  return (
    <Message
      icon={FileUp}
      title="Add an investment account first"
      action={
        <Link to="/accounts" className={LINK}>
          Go to Accounts
        </Link>
      }
    >
      {children}
    </Message>
  );
}

const STATUS: Record<DematItem['status'], (item: DematItem) => string> = {
  new: () => 'New',
  same: () => 'Same as here, updates the price',
  changed: item => `Here ${unitsText(item.before)}, will be ${unitsText(item.units)}`,
  differs: item =>
    `Here ${unitsText(item.before)}. Not changed, because your trades say otherwise. Add what is missing there.`,
};

function DematPart({ ending, rows, accounts, isOnly }: PartProps & { ending: string; isOnly: boolean }) {
  const { id, field } = useChosenAccount(accounts, 'Into this investment account', isOnly);
  const { data, error, isFetching } = usePreviewDemat({ accountId: id, rows, ending });
  const run = useImportDemat();
  const undo = useUndoHoldings();
  const [done, setDone] = useState<{ id: string; count: number }>();
  const title = ending ? `Demat account ending ${ending}` : 'Demat account';
  if (done) {
    return (
      <Section title={title}>
        <Imported
          text={
            done.count > 0
              ? `${plural(done.count, 'holding', 'holdings')} added or changed.`
              : 'Only prices were updated.'
          }
          busy={undo.isPending}
          error={undo.error}
          onUndo={() => undo.mutate(done.id, { onSuccess: () => setDone(undefined) })}
        />
      </Section>
    );
  }
  return (
    <Section title={title}>
      {accounts.length === 0 ? (
        <NoAccount>Use one account for each demat account. It must not hold mutual funds or a deposit.</NoAccount>
      ) : (
        <>
          <div className="px-4 py-3">
            <div className="max-w-96">{field}</div>
          </div>
          {data?.items.map(item => (
            <div key={item.isin} className="flex items-center gap-3 px-4 py-2">
              {item.status === 'differs' && (
                <TriangleAlert size={16} aria-hidden="true" className="shrink-0 text-due" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{item.name}</p>
                <p className="text-small text-muted">
                  {unitsText(item.units)} in the statement. {STATUS[item.status](item)}
                </p>
              </div>
              <Amount value={item.value} className="shrink-0 font-semibold" />
            </div>
          ))}
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <Problem error={error ?? run.error} />
            <Button
              look="main"
              disabled={!data || isFetching || run.isPending}
              onClick={() => run.mutate({ accountId: id, rows, ending }, { onSuccess: setDone })}
            >
              Import
            </Button>
          </div>
        </>
      )}
    </Section>
  );
}

function FolioPart({ rows, accounts }: PartProps) {
  const { id, field } = useChosenAccount(accounts, 'Into this investment account', true);
  const preview = usePreviewCas();
  const run = useImportCas();
  const undo = useUndoHoldings();
  const [done, setDone] = useState<{ id: string; funds: number }>();
  // Another account needs another comparison.
  const schemes = preview.variables?.accountId === id ? preview.data?.schemes : undefined;
  const ready = schemes?.filter(item => !item.problem) ?? [];
  if (done) {
    return (
      <Section title="Mutual fund folios">
        <Imported
          text={`${plural(done.funds, 'fund', 'funds')} added or updated.`}
          busy={undo.isPending}
          error={undo.error}
          onUndo={() => undo.mutate(done.id, { onSuccess: () => setDone(undefined) })}
        />
      </Section>
    );
  }
  return (
    <Section title="Mutual fund folios">
      {accounts.length === 0 ? (
        <NoAccount>Funds need an account of their own, apart from shares.</NoAccount>
      ) : (
        <>
          <div className="px-4 py-3">
            <div className="max-w-96">{field}</div>
          </div>
          {schemes?.map(item => (
            <div key={item.index} className="flex items-center gap-3 px-4 py-2">
              {item.problem && <TriangleAlert size={16} aria-hidden="true" className="shrink-0 text-due" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{item.name}</p>
                <p className="text-small text-muted">
                  {item.problem ?? `Folio ending ${item.folio}, ${item.newEntries > 0 ? 'new' : 'already here'}`}
                </p>
              </div>
              {item.value !== null && <Amount value={item.value} className="shrink-0 font-semibold" />}
            </div>
          ))}
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <Problem error={preview.error ?? run.error} />
            {schemes ? (
              <Button
                look="main"
                disabled={ready.length === 0 || run.isPending}
                onClick={() =>
                  run.mutate(
                    { accountId: id, rows, indexes: ready.map(item => item.index) },
                    { onSuccess: result => setDone(result) }
                  )
                }
              >
                Import {plural(ready.length, 'fund', 'funds')}
              </Button>
            ) : (
              <Button disabled={!id || preview.isPending} onClick={() => preview.mutate({ accountId: id, rows })}>
                Compare with this account
              </Button>
            )}
          </div>
        </>
      )}
    </Section>
  );
}

interface ImportedProps {
  text: string;
  busy: boolean;
  error: Error | null;
  onUndo: () => void;
}

function Imported({ text, busy, error, onUndo }: ImportedProps) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 px-4 py-3">
      <CircleCheck size={16} aria-hidden="true" className="shrink-0 text-gain" />
      <p className="min-w-0 flex-1">{text}</p>
      <Link to="/investments" className={LINK}>
        See investments
      </Link>
      <Button small disabled={busy} onClick={onUndo}>
        Undo
      </Button>
      <Problem error={error} />
    </div>
  );
}
