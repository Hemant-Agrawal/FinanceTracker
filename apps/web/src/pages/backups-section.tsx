import type { BackupKey, BackupRun, BackupStatus } from '@financetracker/contract';
import { TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { useBackups, useBackUpNow, useCreateBackupKey, useEnableBackups } from '@/data/api';
import { formatTime } from '@/lib/date';
import { Button } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';

export function BackupsSection() {
  const { data, error } = useBackups();
  const createKey = useCreateBackupKey();
  const anchor = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();
  const loaded = data !== undefined;

  useEffect(() => {
    if (loaded && hash === '#backups') anchor.current?.scrollIntoView();
  }, [loaded, hash]);

  return (
    <div ref={anchor} id="backups" className="scroll-mt-4">
      <Section title="Backups">
        {error && (
          <div className="px-4 py-3">
            <Problem error={error} />
          </div>
        )}
        {data?.warning && (
          <p className="flex items-start gap-2 px-4 py-3">
            <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
            {data.warning.message}
          </p>
        )}
        {createKey.data ? (
          <SaveKey backupKey={createKey.data} replacing={data?.enabled ?? false} onDone={createKey.reset} />
        ) : (
          data && <Overview status={data} creating={createKey.isPending} onCreateKey={() => createKey.mutate()} />
        )}
        {createKey.error && (
          <div className="px-4 py-3">
            <Problem error={createKey.error} />
          </div>
        )}
      </Section>
    </div>
  );
}

interface OverviewProps {
  status: BackupStatus;
  creating: boolean;
  onCreateKey: () => void;
}

function Overview({ status, creating, onCreateKey }: OverviewProps) {
  const backUpNow = useBackUpNow();
  if (!status.enabled) {
    return (
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <p className="max-w-prose text-muted">
          Once on, everything is saved each day in an encrypted file. Only your backup key can open it, so you save that
          key first.
        </p>
        <Button look="main" disabled={creating} onClick={onCreateKey}>
          Create backup key
        </Button>
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <p className="max-w-prose">
          {status.lastSuccessAt ? `Last good backup: ${formatTime(status.lastSuccessAt)}. ` : 'No good backup yet. '}
          <span className="text-muted">
            {status.offServer ? 'A copy is kept off this server. ' : ''}
            {status.emailsAlerts
              ? 'Admins get an email if backups stop working.'
              : 'Email alerts are off until SMTP is set up on the server.'}
          </span>
        </p>
        <Problem error={backUpNow.error} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={backUpNow.isPending} onClick={() => backUpNow.mutate()}>
            {backUpNow.isPending ? 'Backing up' : 'Back up now'}
          </Button>
          <Button disabled={creating} onClick={onCreateKey}>
            Change key
          </Button>
        </div>
      </div>
      {status.runs.slice(0, 5).map(run => (
        <RunRow key={run.id} run={run} />
      ))}
    </>
  );
}

function RunRow({ run }: { run: BackupRun }) {
  const result = run.succeeded === null ? 'Running' : run.succeeded ? 'Saved' : 'Failed';
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2">
      <div className="min-w-0">
        <p>{formatTime(run.startedAt)}</p>
        {run.problem && <p className="text-small text-muted">{run.problem}</p>}
      </div>
      <p className={`shrink-0 font-semibold ${run.succeeded === false ? 'text-loss' : ''}`}>
        {result}
        {run.succeeded && run.sizeBytes !== null && (
          <span className="font-normal text-muted">, {formatSize(run.sizeBytes)}</span>
        )}
      </p>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

interface SaveKeyProps {
  backupKey: BackupKey;
  replacing: boolean;
  onDone: () => void;
}

/** Backups turn on only after the end of the key is typed back from wherever it was saved. */
function SaveKey({ backupKey, replacing, onDone }: SaveKeyProps) {
  const enable = useEnableBackups();
  const [problem, setProblem] = useState<string>();
  const ending = backupKey.key.slice(-6);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get('ending')).trim().toUpperCase();
    if (typed !== ending) return setProblem('That does not match the end of the key. Check the copy you saved.');
    setProblem(undefined);
    enable.mutate(backupKey.recipient, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-4 px-4 py-3">
      <CopyField
        label="Your backup key"
        value={backupKey.key}
        hint="Shown only now. Save it in a password manager or on paper, not on this server."
      />
      <p className="max-w-prose">
        <strong>Without this key, backups cannot be opened by anyone.</strong>{' '}
        {replacing && 'Backups made until now still need your old key, so keep that one too.'}
      </p>
      <div className="w-full max-w-72">
        <Field
          label="Last 6 characters, from your saved copy"
          name="ending"
          required
          maxLength={6}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <Problem error={problem ?? enable.error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={enable.isPending}>
          {replacing ? 'Use new key' : 'Turn on backups'}
        </Button>
        <Button disabled={enable.isPending} onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
