import type { Account, CasPreview, CasScheme } from '@financetracker/contract';
import { CircleCheck, FileUp, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCurrentUser,
  useImportCas,
  usePastCas,
  usePreviewCas,
  useUndoCas,
  type CasInput,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay, formatTime } from '@/lib/date';
import { readPdf } from '@/lib/open-pdf';
import { withoutPersonalDetails } from '@/lib/pdf-rows';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const MAX_BYTES = 15_000_000;
const LINK = 'font-semibold text-accent underline underline-offset-4';
const plural = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

export function StatementPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const [seen, setSeen] = useState<{ input: CasInput; preview: CasPreview }>();
  const [result, setResult] = useState<{ id: string; funds: number; entries: number }>();
  if (!features.investments) return <NotFoundPage />;
  const editable = accounts.data?.filter(item => item.canEdit && item.kind === 'investment') ?? [];

  return (
    <div className="flex max-w-6xl flex-col gap-3 pb-4">
      <div>
        <h1 className="text-title font-bold">Import a CAS</h1>
        <p className="mt-1 max-w-prose text-muted">
          Ask CAMS or KFintech for a detailed Consolidated Account Statement, from before your first investment until
          today. It arrives by email as a PDF with a password.
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      {accounts.data && editable.length === 0 && (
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
            Your funds are kept in it, and its balance then shows what they are worth.
          </Message>
        </div>
      )}
      <Problem error={accounts.error} />
      {editable.length > 0 && !seen && (
        <OpenFile
          accounts={editable}
          onRead={next => {
            setResult(undefined);
            setSeen(next);
          }}
        />
      )}
      {seen && (
        <Review
          {...seen}
          account={editable.find(item => item.id === seen.input.accountId)}
          onClose={() => setSeen(undefined)}
          onDone={done => {
            setSeen(undefined);
            setResult(done);
          }}
        />
      )}
      {!seen && <PastStatements />}
    </div>
  );
}

interface OpenFileProps {
  accounts: Account[];
  onRead: (seen: { input: CasInput; preview: CasPreview }) => void;
}

function OpenFile({ accounts, onRead }: OpenFileProps) {
  const chosenSpace = useChosenSpace();
  const preview = usePreviewCas();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string>();
  const busy = reading || preview.isPending;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const file = data.get('file') as File;
    if (file.size > MAX_BYTES) return setProblem('This file is larger than 15 MB. Check that it is the CAS.');
    setProblem(undefined);
    preview.reset();
    setReading(true);
    try {
      const rows = withoutPersonalDetails(await readPdf(file, String(data.get('password'))));
      if (rows.length === 0) {
        return setProblem('No funds were found in this PDF. It may be a scan, or saved again with "Print to PDF".');
      }
      const input = { accountId: String(data.get('account')), rows };
      preview.mutate(input, { onSuccess: found => onRead({ input, preview: found }) });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };

  return (
    <Section title="Choose the account and file">
      <form onSubmit={event => void submit(event)} className="flex max-w-104 flex-col items-start gap-4 px-4 py-4">
        <div className="w-full">
          <SelectField
            label="Investment account"
            name="account"
            defaultValue={(accounts.find(item => item.spaceId === chosenSpace) ?? accounts[0]!).id}
            hint="From now on, its balance shows what the funds in it are worth. Use an account that holds nothing else."
          >
            {accounts.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.spaceName})
              </option>
            ))}
          </SelectField>
        </div>
        <label className="w-full font-semibold">
          CAS file
          <input
            type="file"
            name="file"
            required
            accept=".pdf,application/pdf"
            className="mt-1 block w-full font-normal text-muted file:mr-3 file:h-(--control-h) file:cursor-pointer file:rounded-control file:border file:border-solid file:border-field-line file:bg-surface file:px-3 file:font-semibold file:text-ink"
          />
        </label>
        <div className="w-full">
          <Field
            label="Password of the file"
            name="password"
            type="password"
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            hint="The file is opened on this device. The file, its password and your PAN are not sent to the server."
          />
        </div>
        <Problem error={problem ?? preview.error} />
        <Button type="submit" look="main" disabled={busy}>
          {busy ? 'Reading…' : 'Read statement'}
        </Button>
      </form>
    </Section>
  );
}

interface ReviewProps {
  input: CasInput;
  preview: CasPreview;
  account: Account | undefined;
  onClose: () => void;
  onDone: (result: { id: string; funds: number; entries: number }) => void;
}

function Review({ input, preview, account, onClose, onDone }: ReviewProps) {
  const run = useImportCas();
  const ready = preview.schemes.filter(item => !item.problem);
  const stuck = preview.schemes.filter(item => item.problem);
  // Funds that were sold long ago are part of the history too, so everything starts chosen.
  const [chosen, setChosen] = useState(() => new Set(ready.map(item => item.index)));
  const toggle = (index: number) =>
    setChosen(before => {
      const next = new Set(before);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <>
      <p>
        <strong>{formatFullDay(preview.from)}</strong> to <strong>{formatFullDay(preview.to)}</strong>, into{' '}
        <strong>{account?.name}</strong>. Nothing is saved yet.
      </p>
      {account && (
        <p className="max-w-prose text-muted">
          The balance of this account is now <Amount value={account.balance} format="total" />. After the import it is
          the value of all funds in it.
        </p>
      )}
      {stuck.length > 0 && (
        <Section title="Cannot be imported">
          {stuck.map(item => (
            <div key={item.index} className="flex gap-3 px-4 py-2">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-due" aria-hidden="true" />
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-small text-muted">{item.problem}</p>
              </div>
            </div>
          ))}
        </Section>
      )}
      {ready.length > 0 && (
        <Section title="Funds in this statement">
          {ready.map(item => (
            <SchemeRow
              key={item.index}
              item={item}
              checked={chosen.has(item.index)}
              onChange={() => toggle(item.index)}
            />
          ))}
        </Section>
      )}
      <Problem error={run.error} />
      <div className="flex flex-wrap gap-2">
        <Button
          look="main"
          disabled={chosen.size === 0 || run.isPending}
          onClick={() => run.mutate({ ...input, indexes: [...chosen] }, { onSuccess: onDone })}
        >
          Import {plural(chosen.size, 'fund', 'funds')}
        </Button>
        <Button onClick={onClose}>Choose another file</Button>
      </div>
    </>
  );
}

function SchemeRow({ item, checked, onChange }: { item: CasScheme; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-hover">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 shrink-0 accent-accent" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{item.name}</span>
        <span className="block text-small text-muted">
          Folio ending {item.folio},{' '}
          {item.newEntries > 0 ? plural(item.newEntries, 'new line', 'new lines') : 'nothing new'}
        </span>
      </span>
      {item.units > 0 && item.value !== null ? (
        <Amount value={item.value} className="shrink-0 font-semibold" />
      ) : (
        <span className="shrink-0 text-muted">Sold</span>
      )}
    </label>
  );
}

interface ResultProps {
  result: { id: string; funds: number; entries: number };
  onUndone: () => void;
}

function Result({ result, onUndone }: ResultProps) {
  const undo = useUndoCas();
  return (
    <div role="status" className="rounded-card border border-line bg-surface">
      <Message
        icon={CircleCheck}
        title={`Imported ${plural(result.funds, 'fund', 'funds')}`}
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
        {result.entries > 0
          ? `${plural(result.entries, 'line was', 'lines were')} added. Lines you already had were not added again.`
          : 'You already had every line of this statement.'}
      </Message>
      {undo.error && (
        <div className="px-4 pb-4">
          <Problem error={undo.error} />
        </div>
      )}
    </div>
  );
}

function PastStatements() {
  const { data } = usePastCas();
  const undo = useUndoCas();
  if (!data?.length) return null;
  return (
    <Section title="Past statements">
      {undo.error && (
        <div className="px-4 py-3">
          <Problem error={undo.error} />
        </div>
      )}
      {data.map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Statement until {formatFullDay(item.to)}</p>
            <p className="text-small text-muted">
              Into {item.account}, {formatTime(item.createdAt)}
            </p>
          </div>
          {item.canUndo && (
            <Button
              small
              disabled={undo.isPending}
              aria-label={`Undo statement until ${formatFullDay(item.to)}`}
              onClick={() => {
                if (window.confirm('Take back everything this statement added?')) undo.mutate(item.id);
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
