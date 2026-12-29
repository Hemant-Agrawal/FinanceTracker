import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { formatFullDay } from '@/lib/date';
import { PasswordNeeded, readPdf } from '@/lib/open-pdf';
import { readPassbook, type PassbookKind, type PassbookValue } from '@/lib/passbook';
import { PasswordForm, PickFile } from '@/pages/file-parts';
import { Problem } from '@/ui/field';

interface PassbookFillProps {
  kind: PassbookKind;
  onRead: (value: PassbookValue) => void;
}

/** Fills in the form below from a PDF. Nothing is saved until the person has compared it. */
export function PassbookFill({ kind, onRead }: PassbookFillProps) {
  const [locked, setLocked] = useState<File>();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [found, setFound] = useState<PassbookValue>();
  const open = async (file: File, password = '') => {
    if (reading) return;
    setProblem(undefined);
    setFound(undefined);
    setReading(true);
    try {
      const value = readPassbook(await readPdf(file, password), kind);
      setLocked(undefined);
      setFound(value);
      onRead(value);
    } catch (error) {
      if (error instanceof PasswordNeeded) {
        setLocked(file);
        // Asking for it the first time is no mistake.
        if (!password) return;
      } else setLocked(undefined);
      setProblem((error as Error).message);
    } finally {
      setReading(false);
    }
  };
  return (
    <div className="mb-5 flex flex-col items-start gap-3 rounded-card border border-line p-3">
      {locked ? (
        <PasswordForm
          name={locked.name}
          busy={reading}
          error={problem}
          onOpen={password => void open(locked, password)}
          onCancel={() => {
            setLocked(undefined);
            setProblem(undefined);
          }}
        />
      ) : (
        <>
          <p className="text-muted">
            {kind === 'epf'
              ? 'Have your EPF passbook as a PDF? It can fill this in. The pension part is not counted.'
              : 'Have your NPS transaction statement as a PDF? It can fill this in.'}{' '}
            The file stays on this device.
          </p>
          <PickFile
            label="Read from PDF"
            accept=".pdf,application/pdf"
            busy={reading}
            onPick={file => void open(file)}
          />
          <Problem error={problem} />
          {found && (
            <p role="status" className="flex items-start gap-2">
              <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gain" />
              Filled in for {formatFullDay(found.day)}. Compare it with the PDF, then save.
            </p>
          )}
        </>
      )}
    </div>
  );
}
