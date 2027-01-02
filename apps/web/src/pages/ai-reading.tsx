import type { FileReader, ReadResult } from '@richebutler/contract';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { readPart } from '@/data/api';
import { partsOf, tableOf } from '@/lib/ai-text';
import { openForAi } from '@/lib/open-for-ai';
import { statementPlace, type StatementAccount } from '@/pages/statement-account';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';

interface AiReadingProps {
  file: File;
  password: string;
  account: StatementAccount;
  reader: FileReader;
  onRead: (read: { text: string; doubts: string[]; byAi: { leftOut: number } }) => void;
  onCancel: () => void;
}

/** Shows exactly what would be sent and to whom, and sends it only after a tap. */
export function AiReading({ file, password, account, reader, onRead, onCancel }: AiReadingProps) {
  const id = useId();
  const opened = useQuery({
    queryKey: ['for-ai', file.name, file.size, file.lastModified],
    queryFn: () => openForAi(file, password),
    // Kept only while this is on screen.
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });
  const [typed, setTyped] = useState<string>();
  const [progress, setProgress] = useState<{ done: number; all: number }>();
  const [problem, setProblem] = useState<string>();
  const running = useRef<AbortController>(undefined);
  /** Parts that were read already, so trying again only asks for the rest. */
  const finished = useRef(new Map<string, ReadResult>());
  useEffect(() => () => running.current?.abort(), []);

  const text = typed ?? opened.data?.text;
  const pictures = opened.data?.pictures;

  const send = async () => {
    const parts = pictures
      ? pictures.map(item => ({ picture: item.slice(item.indexOf(',') + 1) }))
      : partsOf(text ?? '').map(item => ({ text: item }));
    if (parts.length === 0) return setProblem(t('There is nothing to read.'));
    const control = new AbortController();
    running.current = control;
    setProblem(undefined);
    const results: ReadResult[] = [];
    let [next, done] = [0, 0];
    setProgress({ done, all: parts.length });
    const work = async () => {
      while (next < parts.length) {
        const index = next++;
        const part = parts[index]!;
        const key = `${index} ${Object.values(part)[0]}`;
        const result =
          finished.current.get(key) ?? (await readPart({ ...statementPlace(account), ...part }, control.signal));
        finished.current.set(key, result);
        results[index] = result;
        setProgress({ done: ++done, all: parts.length });
      }
    };
    try {
      // A computer at home reads one part at a time.
      await Promise.all(Array.from({ length: reader.isLocal ? 1 : 3 }, work));
      const rows = results.flatMap(item => item.rows);
      if (rows.length === 0) return setProblem(t('No transactions were found in this file.'));
      onRead({
        text: tableOf(rows),
        doubts: [...new Set(results.flatMap(item => item.doubts))].sort(),
        byAi: { leftOut: results.reduce((sum, item) => sum + item.leftOut, 0) },
      });
    } catch (error) {
      if (!control.signal.aborted) setProblem((error as Error).message);
      control.abort();
    } finally {
      setProgress(undefined);
    }
  };

  return (
    <Section title={t('Read {name} with AI', { name: file.name })}>
      <div className="flex flex-col items-start gap-4 px-4 py-4">
        <p className="max-w-prose">
          {rich('{word} Nothing is added before you have checked the rows.', {
            word: reader.isLocal ? (
              <>
                {rich('This goes to the model {strong} on {strong2}, in your server’s own network.', {
                  strong: <strong>{reader.model}</strong>,
                  strong2: <strong>{reader.host}</strong>,
                })}
              </>
            ) : (
              <>
                {rich(
                  'This goes to {strong}, a company outside your server. What it does with it is not in this app’s hands. The model is {strong2}.',
                  { strong: <strong>{reader.host}</strong>, strong2: <strong>{reader.model}</strong> }
                )}
              </>
            ),
          })}
        </p>
        {opened.isPending && (
          <div aria-busy="true" aria-label={t('Opening the file')} className="skeleton h-40 w-full rounded-card" />
        )}
        <Problem error={opened.error} />
        {text !== undefined && (
          <div className="w-full">
            <label htmlFor={id} className="mb-1 block font-semibold">
              {t('This text is sent')}
            </label>
            <textarea
              id={id}
              value={text}
              disabled={progress !== undefined}
              spellCheck={false}
              wrap="off"
              aria-describedby={`${id}-hint`}
              onChange={event => setTyped(event.target.value)}
              className="h-72 w-full rounded-control border border-field-line bg-surface p-3 font-mono text-small whitespace-pre max-md:text-base"
            />
            <p id={`${id}-hint`} className="mt-1 text-small text-muted">
              {t(
                'PAN, email addresses and long numbers are already hidden. Delete what else should stay here, such as your name and address at the top.'
              )}
            </p>
          </div>
        )}
        {pictures && (
          <div className="flex w-full flex-col gap-2">
            <p className="font-semibold">
              {pictures.length === 1 ? t('This picture is sent') : t('These pictures are sent')}
            </p>
            <div className="flex max-w-full gap-3 overflow-x-auto">
              {pictures.map((item, index) => (
                <img
                  key={index}
                  src={item}
                  alt={t('Page {index}', { index: index + 1 })}
                  className="max-h-80 rounded-control border border-line"
                />
              ))}
            </div>
            <p className="text-small text-muted">
              {t('With everything on it, also a name or account number. Cover those before taking the photo.')}
            </p>
          </div>
        )}
        <Problem error={problem} />
        {progress && (
          <p role="status">
            {progress.all === 1
              ? t('Reading. This can take a minute.')
              : t('Read {done} of {all} parts. This can take a few minutes.', {
                  done: progress.done,
                  all: progress.all,
                })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button look="main" disabled={!opened.data || progress !== undefined} onClick={() => void send()}>
            {progress ? t('Reading') : problem ? t('Try again') : t('Send and read')}
          </Button>
          <Button onClick={onCancel}>{t('Cancel')}</Button>
        </div>
      </div>
    </Section>
  );
}
