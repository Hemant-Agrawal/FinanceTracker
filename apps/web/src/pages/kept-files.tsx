import { CircleCheck, Download, FileText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useKeepStatement, useStatementOf, useStatements, type StatementLink } from '@/data/statements';
import { t } from '@/lib/i18n';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';

const LINK = 'font-semibold text-accent underline underline-offset-4';
export const addressOfStatement = (id: string) => `/api/statements/${id}`;

/** Keeps the original after an import, and says so. The import itself is done, whatever happens here. */
export function KeepFile({ file, link }: { file: File; link: StatementLink }) {
  const { mutate, isSuccess, error } = useKeepStatement();
  const started = useRef(false);
  const keep = () => mutate({ file, link });
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mutate({ file, link });
  }, [mutate, file, link]);
  if (error) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="font-medium">{t('The rows were imported, but the original file could not be kept.')}</p>
        <Problem error={error} />
        <Button small onClick={keep}>
          {t('Try again')}
        </Button>
      </div>
    );
  }
  return (
    <p role="status" className="flex items-center gap-2 text-small text-muted">
      {isSuccess && <CircleCheck size={14} aria-hidden="true" className="shrink-0 text-gain" />}
      {isSuccess ? (
        <span>
          {t('The original file is kept for you.')}{' '}
          <Link to="/statements" className={LINK}>
            {t('See statements')}
          </Link>
        </span>
      ) : (
        t('Keeping the original file…')
      )}
    </p>
  );
}

/** A small button for the original in a list of imports. */
export function OriginalButton({ id, name }: { id: string | null; name: string }) {
  if (!id) return null;
  return (
    <a
      href={addressOfStatement(id)}
      target="_blank"
      rel="noreferrer"
      aria-label={t('Open the original file of {name}', { name })}
      title={t('Original file')}
      className="inline-flex size-(--control-h-small) shrink-0 items-center justify-center rounded-control border border-line hover:bg-hover"
    >
      <Download size={14} aria-hidden="true" />
    </a>
  );
}

/** The statement a transaction came from. */
export function StatementOfEntry({ id, isImported }: { id: string; isImported: boolean }) {
  const { data } = useStatementOf(id, isImported);
  if (!data?.statement) return null;
  return (
    <div>
      <p className="mb-1 font-semibold">{t('From this statement')}</p>
      <a href={addressOfStatement(data.statement.id)} target="_blank" rel="noreferrer" className={LINK_BUTTON}>
        <FileText size={16} aria-hidden="true" />
        <span className="max-w-60 truncate">{data.statement.name}</span>
      </a>
    </div>
  );
}

const SHOWN = 5;

/** The newest statements of one account, on its page. */
export function AccountStatements({ accountId }: { accountId: string }) {
  const { data } = useStatements(accountId);
  if (!data?.length) return null;
  return (
    <Section
      title={t('Statements')}
      action={
        <Link to="/statements" className={LINK}>
          {t('See all')}
        </Link>
      }
    >
      {data.slice(0, SHOWN).map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-2">
          <span className="min-w-0 flex-1 truncate">{item.name}</span>
          <OriginalButton id={item.id} name={item.name} />
        </div>
      ))}
    </Section>
  );
}
