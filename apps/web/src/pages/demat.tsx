import type { Account, CasScheme, DematItem, DematStatement } from '@richebutler/contract';
import { CircleCheck, FileUp, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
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
import { useMailedFile } from '@/data/mailed-statements';
import { useRememberPassword } from '@/data/statements';
import { withPassword } from '@/lib/with-password';
import { formatFullDay } from '@/lib/date';
import { dematRows, isDemat } from '@/lib/demat-rows';
import { PasswordNeeded, readPdf } from '@/lib/open-pdf';
import { usePassedFile } from '@/lib/passed-file';
import { PasswordForm, PickFile } from '@/pages/file-parts';
import { changeOf, HoldingChanges, UnitsLine, unitsChange, unitsText } from '@/pages/import-summary';
import { KeepFile } from '@/pages/kept-files';
import { NotFoundPage } from '@/pages/not-found';
import { PastHoldingImports } from '@/pages/past-holding-imports';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

const LINK = 'font-semibold text-accent underline underline-offset-4';
export const plural = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

/** The monthly CAS of NSDL or CDSL: what is held on one day, in all demat accounts and folios. */
export function DematPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const past = usePastTrades();
  const read = useReadDemat();
  const mailed = useMailedFile();
  const passed = usePassedFile();
  const rememberPassword = useRememberPassword();
  /** Parts of a statement from Gmail that were imported. It is done with the last one. */
  const [imported, setImported] = useState(0);
  const [file, setFile] = useState<{ source: File; rows: string[]; statement: DematStatement }>();
  const [locked, setLocked] = useState<File>();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string>();
  const given = mailed.file ?? passed?.file;
  useEffect(() => {
    if (given) void open(given, passed?.password);
    // Once for each file. What `open` uses besides does not matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given]);
  if (!features.investments) return <NotFoundPage />;
  const busy = reading || read.isPending;

  async function open(picked: File, typed = '', remember = false) {
    if (busy) return;
    setProblem(undefined);
    read.reset();
    setReading(true);
    try {
      const { content: all } = await withPassword(password => readPdf(picked, password), typed);
      setLocked(undefined);
      if (remember) rememberPassword.mutate({ label: 'Demat CAS', password: typed });
      if (!isDemat(all)) {
        return setProblem(t('This is not a CAS from NSDL or CDSL. For one from CAMS or KFintech, use Import a CAS.'));
      }
      const rows = dematRows(all);
      read.mutate(rows, { onSuccess: statement => setFile({ source: picked, rows, statement }) });
    } catch (error) {
      if (error instanceof PasswordNeeded) {
        setLocked(picked);
        // Asking for it the first time is no mistake.
        if (!typed) return;
      } else setLocked(undefined);
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  }
  const partDone = () => {
    const parts = file!.statement.demats.length + Number(file!.statement.folios.count > 0);
    if (imported + 1 === parts) mailed.done();
    setImported(imported + 1);
  };
  const usable = (holds: 'stock' | 'fund') =>
    accounts.data?.filter(
      item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === holds)
    ) ?? [];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-title font-bold">{t('Import a demat CAS')}</h1>
        <p className="mt-1 max-w-prose text-muted">
          {t(
            'NSDL or CDSL emails this PDF every month. It lists your shares, ETFs, bonds and funds on one day, but not what you paid. For gains, also import your trades or the detailed CAS from CAMS.'
          )}
        </p>
      </div>
      <Problem error={accounts.error ?? mailed.error} />
      {!file && (
        <Section title={t('Choose the file')}>
          <div className="flex flex-col items-start gap-4 px-4 py-4">
            {locked ? (
              <PasswordForm
                name={locked.name}
                busy={busy}
                error={problem}
                isMailed={mailed.file !== undefined}
                onOpen={(password, remember) => void open(locked, password, remember)}
                onCancel={() => {
                  setLocked(undefined);
                  setProblem(undefined);
                }}
              />
            ) : (
              <>
                <PickFile
                  label={t('Choose PDF')}
                  accept=".pdf,application/pdf"
                  busy={busy}
                  onPick={next => void open(next)}
                />
                <p className="text-small text-muted">
                  {t(
                    'The file is opened on this device. After the import, the PDF is kept on your server as it came, encrypted and only for you.'
                  )}
                </p>
                <Problem error={problem ?? read.error ?? rememberPassword.error} />
              </>
            )}
          </div>
        </Section>
      )}
      {file && accounts.data && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0">
              {rich('What you had on {strong}. Import each part into its own account.', {
                strong: <strong>{formatFullDay(file.statement.date)}</strong>,
              })}
            </p>
            <Button onClick={() => setFile(undefined)}>{t('Choose another file')}</Button>
          </div>
          {file.statement.unread.length > 0 && (
            <p role="alert" className="flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3">
              <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
              <span>
                {rich('Without a price, or not readable, so left out: {join}. You can add them by hand.', {
                  join: file.statement.unread.join(', '),
                })}
              </span>
            </p>
          )}
          {file.statement.demats.map(item => (
            <DematPart
              key={item.ending}
              ending={item.ending}
              source={file.source}
              rows={file.rows}
              accounts={usable('stock')}
              isOnly={file.statement.demats.length === 1}
              onDone={partDone}
            />
          ))}
          {file.statement.folios.count > 0 && (
            <FolioPart source={file.source} rows={file.rows} accounts={usable('fund')} onDone={partDone} />
          )}
        </>
      )}
      {!file && <PastHoldingImports title={t('Past imports')} items={past.data} />}
    </div>
  );
}

interface PartProps {
  source: File;
  rows: string[];
  accounts: Account[];
  /** Called each time this part was imported. */
  onDone: () => void;
}

function useChosenAccount(accounts: Account[], name: string, isOnly: boolean) {
  const [chosen, setChosen] = useState('');
  // With several parts, a guess could put two demat accounts into one.
  const guess = accounts[0];
  const id = chosen || (isOnly && guess ? guess.id : '');
  const field = (
    <SelectField label={name} value={id} onChange={event => setChosen(event.target.value)}>
      <option value="">{t('Choose')}</option>
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {item.name} ({spaceTitle(item.spaceName)})
        </option>
      ))}
    </SelectField>
  );
  return { id, field };
}

export function NoAccount({ children }: { children: string }) {
  return (
    <Message
      icon={FileUp}
      title={t('Add an investment account first')}
      action={
        <Link to="/accounts" className={LINK}>
          {t('Go to Accounts')}
        </Link>
      }
    >
      {children}
    </Message>
  );
}

export const STATUS: Record<DematItem['status'], (item: DematItem) => string> = {
  new: () => t('New'),
  same: () => t('Same as here, updates the price'),
  changed: item => unitsChange({ before: item.before, after: item.units })!,
  differs: item =>
    t('Here {unitsText}. Not changed, because your trades say otherwise. Add what is missing there.', {
      unitsText: unitsText(item.before),
    }),
};

/** Everything that was counted, with what the trades here contradict on top, because it is left as it is. */
export function CountedChanges({ items, text }: { items: DematItem[]; text: (item: DematItem) => ReactNode }) {
  const stuck = items.filter(item => item.status === 'differs');
  const row = (item: DematItem) => <CountedRow key={item.isin || item.name} item={item} text={text(item)} />;
  return (
    <div className="flex flex-col gap-3 p-3">
      {stuck.length > 0 && <Section title={t('Cannot be imported')}>{stuck.map(row)}</Section>}
      <HoldingChanges
        items={items.filter(item => item.status !== 'differs')}
        stuck={stuck.length}
        changeOf={({ status }) => (status === 'differs' ? 'same' : status)}
        row={row}
      />
    </div>
  );
}

/** One security that is counted, and what would happen to it. */
function CountedRow({ item, text }: { item: DematItem; text: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      {item.status === 'differs' && <TriangleAlert size={16} aria-hidden="true" className="shrink-0 text-due" />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{item.name}</p>
        <p className="text-small text-muted">{text}</p>
      </div>
      <Amount value={item.value} className="shrink-0 font-semibold" />
    </div>
  );
}

function DematPart({
  ending,
  source,
  rows,
  accounts,
  isOnly,
  onDone,
}: PartProps & { ending: string; isOnly: boolean }) {
  const { id, field } = useChosenAccount(accounts, t('Into this investment account'), isOnly);
  const { data, error, isFetching } = usePreviewDemat({ accountId: id, rows, ending });
  const run = useImportDemat();
  const undo = useUndoHoldings();
  const [done, setDone] = useState<{ id: string; count: number }>();
  const title = ending ? t('Demat account ending {ending}', { ending }) : t('Demat account');
  if (done) {
    return (
      <Section title={title}>
        <Imported
          source={source}
          id={done.id}
          text={
            done.count > 0
              ? t('{plural} added or changed.', { plural: plural(done.count, t('holding'), t('holdings')) })
              : t('Only prices were updated.')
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
        <NoAccount>
          {t('Use one account for each demat account. It must not hold mutual funds or a deposit.')}
        </NoAccount>
      ) : (
        <>
          <div className="px-4 py-3">
            <div className="max-w-96">{field}</div>
          </div>
          {data && (
            <CountedChanges
              items={data.items}
              text={item =>
                rich('{unitsText} in the statement. {value}', {
                  unitsText: unitsText(item.units),
                  value: STATUS[item.status](item),
                })
              }
            />
          )}
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <Problem error={error ?? run.error} />
            <Button
              look="main"
              disabled={!data || isFetching || run.isPending}
              onClick={() =>
                run.mutate(
                  { accountId: id, rows, ending },
                  {
                    onSuccess: result => {
                      setDone(result);
                      onDone();
                    },
                  }
                )
              }
            >
              {t('Import')}
            </Button>
          </div>
        </>
      )}
    </Section>
  );
}

function FolioPart({ source, rows, accounts, onDone }: PartProps) {
  const { id, field } = useChosenAccount(accounts, t('Into this investment account'), true);
  const preview = usePreviewCas();
  const run = useImportCas();
  const undo = useUndoHoldings();
  const [done, setDone] = useState<{ id: string; funds: number }>();
  // Another account needs another comparison.
  const schemes = preview.variables?.accountId === id ? preview.data?.schemes : undefined;
  const ready = schemes?.filter(item => !item.problem) ?? [];
  const stuck = schemes?.filter(item => item.problem) ?? [];
  const row = (item: CasScheme) => (
    <div key={item.index} className="flex items-center gap-3 px-4 py-2">
      {item.problem && <TriangleAlert size={16} aria-hidden="true" className="shrink-0 text-due" />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{item.name}</p>
        <p className="text-small text-muted">
          {item.problem ??
            t('Folio ending {folio}, {word}', {
              folio: item.folio,
              word: item.before === null ? t('new') : t('already here'),
            })}
        </p>
        {!item.problem && <UnitsLine before={item.before} after={item.after ?? item.units} unit={t('units')} />}
      </div>
      {item.value !== null && <Amount value={item.value} className="shrink-0 font-semibold" />}
    </div>
  );
  if (done) {
    return (
      <Section title={t('Mutual fund folios')}>
        <Imported
          source={source}
          id={done.id}
          text={t('{plural} added or updated.', { plural: plural(done.funds, t('fund'), t('funds')) })}
          busy={undo.isPending}
          error={undo.error}
          onUndo={() => undo.mutate(done.id, { onSuccess: () => setDone(undefined) })}
        />
      </Section>
    );
  }
  return (
    <Section title={t('Mutual fund folios')}>
      {accounts.length === 0 ? (
        <NoAccount>{t('Funds need an account of their own, apart from shares.')}</NoAccount>
      ) : (
        <>
          <div className="px-4 py-3">
            <div className="max-w-96">{field}</div>
          </div>
          {schemes && (
            <div className="flex flex-col gap-3 p-3">
              {stuck.length > 0 && <Section title={t('Cannot be imported')}>{stuck.map(row)}</Section>}
              <HoldingChanges
                items={ready}
                stuck={stuck.length}
                changeOf={({ before, after, units, newEntries }) =>
                  changeOf({ before, after: after ?? units, added: newEntries })
                }
                row={row}
              />
            </div>
          )}
          <div className="flex flex-col items-start gap-3 px-4 py-3">
            <Problem error={preview.error ?? run.error} />
            {schemes ? (
              <Button
                look="main"
                disabled={ready.length === 0 || run.isPending}
                onClick={() =>
                  run.mutate(
                    { accountId: id, rows, indexes: ready.map(item => item.index) },
                    {
                      onSuccess: result => {
                        setDone(result);
                        onDone();
                      },
                    }
                  )
                }
              >
                {rich('Import {plural}', { plural: plural(ready.length, t('fund'), t('funds')) })}
              </Button>
            ) : (
              <Button disabled={!id || preview.isPending} onClick={() => preview.mutate({ accountId: id, rows })}>
                {t('Compare with this account')}
              </Button>
            )}
          </div>
        </>
      )}
    </Section>
  );
}

interface ImportedProps {
  /** The file it came from, to keep it. A broker sends none. */
  source?: File;
  id: string;
  text: string;
  busy: boolean;
  error: Error | null;
  onUndo: () => void;
}

export function Imported({ source, id, text, busy, error, onUndo }: ImportedProps) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 px-4 py-3">
      <CircleCheck size={16} aria-hidden="true" className="shrink-0 text-gain" />
      <p className="min-w-0 flex-1">{text}</p>
      <Link to="/investments" className={LINK}>
        {t('See investments')}
      </Link>
      <Button small disabled={busy} onClick={onUndo}>
        {t('Undo')}
      </Button>
      {source && (
        <div className="w-full">
          <KeepFile file={source} link={{ holdings: id }} />
        </div>
      )}
      <Problem error={error} />
    </div>
  );
}
