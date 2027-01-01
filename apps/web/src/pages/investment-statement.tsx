import type { Account, CasPreview, CasScheme } from '@richebutler/contract';
import { CircleCheck, FileUp, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCurrentUser,
  useImportCas,
  usePastCas,
  usePreviewCas,
  useUndoHoldings,
  type CasInput,
} from '@/data/api';
import { useMailedFile } from '@/data/mailed-statements';
import { useRememberPassword } from '@/data/statements';
import { withPassword } from '@/lib/with-password';
import { formatFullDay } from '@/lib/date';
import { isDemat } from '@/lib/demat-rows';
import { readPdf } from '@/lib/open-pdf';
import { usePassedFile } from '@/lib/passed-file';
import { withoutPersonalDetails } from '@/lib/pdf-rows';
import { changeOf, HoldingChanges, UnitsLine } from '@/pages/import-summary';
import { PasswordHints, RememberPassword } from '@/pages/file-parts';
import { KeepFile } from '@/pages/kept-files';
import { NotFoundPage } from '@/pages/not-found';
import { PastHoldingImports } from '@/pages/past-holding-imports';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

const MAX_BYTES = 15_000_000;
const LINK = 'font-semibold text-accent underline underline-offset-4';
const plural = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

interface Seen {
  input: CasInput;
  preview: CasPreview;
  file: File;
}
interface Done {
  id: string;
  funds: number;
  entries: number;
  file: File;
}

export function StatementPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const past = usePastCas();
  const mailed = useMailedFile();
  const passed = usePassedFile();
  const [seen, setSeen] = useState<Seen>();
  const [result, setResult] = useState<Done>();
  /** After its import, another file can be chosen. */
  const [isPassedDone, setPassedDone] = useState(false);
  if (!features.investments) return <NotFoundPage />;
  const editable =
    accounts.data?.filter(
      item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === 'fund')
    ) ?? [];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{t('Import a CAS')}</h1>
        <p className="mt-1 max-w-prose text-muted">
          {t(
            'Ask CAMS or KFintech for a detailed Consolidated Account Statement, from before your first investment until today. It arrives by email as a PDF with a password.'
          )}
        </p>
      </div>
      {result && <Result result={result} onUndone={() => setResult(undefined)} />}
      {accounts.data && editable.length === 0 && (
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
            {t(
              'It must not be used for stocks or a deposit. Your funds are kept in it, and its balance then shows what they are worth.'
            )}
          </Message>
        </div>
      )}
      <Problem error={accounts.error ?? mailed.error} />
      {editable.length > 0 && !seen && !mailed.isLoading && (
        <OpenFile
          key={mailed.file ? 'mailed' : passed && !isPassedDone ? 'passed' : 'picked'}
          given={mailed.file ?? (isPassedDone ? undefined : passed?.file)}
          password={passed?.password}
          isMailed={mailed.file !== undefined}
          accounts={editable}
          onRead={next => {
            setResult(undefined);
            setSeen(next);
          }}
        />
      )}
      {seen && (
        <Review
          input={seen.input}
          preview={seen.preview}
          account={editable.find(item => item.id === seen.input.accountId)}
          onClose={() => {
            setSeen(undefined);
            setPassedDone(true);
          }}
          onDone={done => {
            setSeen(undefined);
            setPassedDone(true);
            setResult({ ...done, file: seen.file });
            mailed.done();
          }}
        />
      )}
      {!seen && <PastHoldingImports title={t('Past statements')} items={past.data} />}
    </div>
  );
}

interface OpenFileProps {
  accounts: Account[];
  /** From Gmail or the page for importing, so there is nothing to choose. */
  given: File | undefined;
  /** What already opened it. */
  password: string | undefined;
  isMailed: boolean;
  onRead: (seen: Seen) => void;
}

function OpenFile({ accounts, given, password, isMailed, onRead }: OpenFileProps) {
  const rememberPassword = useRememberPassword();
  const preview = usePreviewCas();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string>();
  const busy = reading || preview.isPending;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const file = given ?? (data.get('file') as File);
    if (file.size > MAX_BYTES) return setProblem(t('This file is larger than 15 MB. Check that it is the CAS.'));
    setProblem(undefined);
    preview.reset();
    setReading(true);
    try {
      const typed = String(data.get('password') ?? password ?? '');
      const { content: all } = await withPassword(one => readPdf(file, one), typed);
      if (typed && data.get('remember') !== null) rememberPassword.mutate({ label: 'CAS', password: typed });
      if (isDemat(all)) {
        return setProblem(t('This CAS is from NSDL or CDSL. Go to Net worth, Add asset or loan, Everything in demat.'));
      }
      const rows = withoutPersonalDetails(all);
      if (rows.length === 0) {
        return setProblem(t('No funds were found in this PDF. It may be a scan, or saved again with "Print to PDF".'));
      }
      const input = { accountId: String(data.get('account')), rows };
      preview.mutate(input, { onSuccess: found => onRead({ input, preview: found, file }) });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };

  return (
    <Section title={t('Choose the account and file')}>
      <form onSubmit={event => void submit(event)} className="flex max-w-104 flex-col items-start gap-4 px-4 py-4">
        <div className="w-full">
          <SelectField
            label={t('Investment account')}
            name="account"
            defaultValue={accounts[0]!.id}
            hint={t(
              'From now on, its balance shows what the funds in it are worth. Use an account that holds nothing else.'
            )}
          >
            {accounts.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} ({spaceTitle(item.spaceName)})
              </option>
            ))}
          </SelectField>
        </div>
        {given && <p>{isMailed ? t('The file is from your mail.') : given.name}</p>}
        <label className="w-full font-semibold" hidden={given !== undefined}>
          {t('CAS file')}
          <input
            type="file"
            name="file"
            required={!given}
            accept=".pdf,application/pdf"
            className="mt-1 block w-full font-normal text-muted file:mr-3 file:h-(--control-h) file:cursor-pointer file:rounded-control file:border file:border-solid file:border-field-line file:bg-surface file:px-3 file:font-semibold file:text-ink"
          />
        </label>
        {!password && (
          <>
            <div className="w-full">
              <Field
                label={t('Password of the file')}
                name="password"
                type="password"
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
                hint={t('Leave it empty to try the passwords you saved.')}
              />
            </div>
            <PasswordHints />
            <RememberPassword isMailed={isMailed} />
          </>
        )}
        <p className="text-small text-muted">
          {t(
            'The file is opened on this device. After the import, the PDF is kept on your server as it came, encrypted and only for you.'
          )}
        </p>
        <Problem error={problem ?? preview.error ?? rememberPassword.error} />
        <Button type="submit" look="main" disabled={busy}>
          {busy ? t('Reading…') : t('Read statement')}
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
        {rich('{strong} to {strong2}, into {strong3}. Nothing is saved yet.', {
          strong: <strong>{formatFullDay(preview.from)}</strong>,
          strong2: <strong>{formatFullDay(preview.to)}</strong>,
          strong3: <strong>{account?.name}</strong>,
        })}
      </p>
      {account && (
        <p className="max-w-prose text-muted">
          {rich('The balance of this account is now {amount}. After the import it is the value of all funds in it.', {
            amount: <Amount value={account.balance} format="total" />,
          })}
        </p>
      )}
      {stuck.length > 0 && (
        <Section title={t('Cannot be imported')}>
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
      <HoldingChanges
        items={ready}
        stuck={stuck.length}
        changeOf={changeIn}
        row={item => (
          <SchemeRow
            key={item.index}
            item={item}
            checked={chosen.has(item.index)}
            onChange={() => toggle(item.index)}
          />
        )}
      />
      <Problem error={run.error} />
      <div className="flex flex-wrap gap-2">
        <Button
          look="main"
          disabled={chosen.size === 0 || run.isPending}
          onClick={() => run.mutate({ ...input, indexes: [...chosen] }, { onSuccess: onDone })}
        >
          {rich('Import {plural}', { plural: plural(chosen.size, t('fund'), t('funds')) })}
        </Button>
        <Button onClick={onClose}>{t('Choose another file')}</Button>
      </div>
    </>
  );
}

const changeIn = ({ before, after, units, newEntries }: CasScheme) =>
  changeOf({ before, after: after ?? units, added: newEntries });

function SchemeRow({ item, checked, onChange }: { item: CasScheme; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-hover">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 shrink-0 accent-accent" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{item.name}</span>
        <span className="block text-small text-muted">
          {rich('Folio ending {folio}, {word}', {
            folio: item.folio,
            word: item.newEntries > 0 ? plural(item.newEntries, t('new line'), t('new lines')) : t('nothing new'),
          })}
        </span>
        <UnitsLine before={item.before} after={item.after ?? item.units} unit={t('units')} />
      </span>
      {item.units > 0 && item.value !== null ? (
        <Amount value={item.value} className="shrink-0 font-semibold" />
      ) : (
        <span className="shrink-0 text-muted">{t('Sold')}</span>
      )}
    </label>
  );
}

interface ResultProps {
  result: Done;
  onUndone: () => void;
}

function Result({ result, onUndone }: ResultProps) {
  const undo = useUndoHoldings();
  return (
    <div role="status" className="rounded-card border border-line bg-surface">
      <Message
        icon={CircleCheck}
        title={t('Imported {plural}', { plural: plural(result.funds, t('fund'), t('funds')) })}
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
        {result.entries > 0
          ? t('{plural} added. Lines you already had were not added again.', {
              plural: plural(result.entries, t('line was'), t('lines were')),
            })
          : t('You already had every line of this statement.')}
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
