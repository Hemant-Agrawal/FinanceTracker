import type { ReaderSettings } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useFileReader, useReaderSettings, useRemoveReader, useSetReader } from '@/data/api';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Section } from '@/ui/section';
import { t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

type Provider = ReaderSettings['provider'];
type Saved = (ReaderSettings & { hasKey: boolean }) | null;
const DEFAULT_MODEL = 'claude-opus-5-6';

/** Whether the container that finds text in pictures is there. It is started on the server, not from here. */
export function ScannerSection() {
  const { data, error } = useFileReader();
  return (
    <Section title={t('Text recognition')}>
      <div className="px-4 py-3">
        <Problem error={error} />
        {!data && !error && <Skeleton plain count={1} />}
        {data && (
          <p className="max-w-prose text-muted">
            {data.canScan
              ? t(
                  'Running. Scans of statements and photos of receipts are read on this server, and nothing is sent out.'
                )
              : t(
                  'Not running. It reads scans of statements and photos of receipts on this server, without AI from outside. How to start it is in the guide, under “Read scans, photos and receipts”. It needs about 1 GB of memory.'
                )}
          </p>
        )}
      </div>
    </Section>
  );
}

/** Which AI model may read statements and receipts. Off until an admin sets one up. */
export function ReaderSection() {
  const { data, error } = useReaderSettings();
  const remove = useRemoveReader();
  const [editing, setEditing] = useState(false);
  const saved = data?.settings;
  return (
    <Section title={t('AI for reading files')}>
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <Problem error={error} />
        {!data && !error && (
          <div className="w-full">
            <Skeleton plain count={2} />
          </div>
        )}
        {data && !editing && (
          <>
            <p className="max-w-prose text-muted">
              {saved
                ? t('On. People can send a PDF, photo or receipt to {model} at {word}. They see what is sent first.', {
                    model: saved.model,
                    word: saved.provider === 'claude' ? 'Anthropic' : saved.address,
                  })
                : t(
                    'Off. The app reads PDFs by itself. A model can help with scans, photos, receipts and unusual layouts. Use your own API key, or a model on your own computer.'
                  )}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setEditing(true)}>{saved ? t('Change') : t('Set up')}</Button>
              {saved && (
                <Button
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(t('Turn off reading with AI? The saved key is deleted.')))
                      remove.mutate(undefined);
                  }}
                >
                  {t('Turn off')}
                </Button>
              )}
            </div>
            <Problem error={remove.error} />
          </>
        )}
        {data && editing && <ReaderForm saved={saved ?? null} onDone={() => setEditing(false)} />}
      </div>
    </Section>
  );
}

function ReaderForm({ saved, onDone }: { saved: Saved; onDone: () => void }) {
  const save = useSetReader();
  const [provider, setProvider] = useState<Provider>(saved?.provider ?? 'claude');
  const [address, setAddress] = useState(saved?.address ?? '');
  const isClaude = provider === 'claude';
  // A key is only kept for the address it was entered for.
  const keepsKey = saved?.hasKey && saved.provider === provider && (isClaude || saved.address === address.trim());
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save.mutate(
      { provider, address, model: String(data.get('model')), key: String(data.get('key')) || undefined },
      { onSuccess: onDone }
    );
  };
  return (
    <form onSubmit={submit} className="flex w-full max-w-lg flex-col gap-4">
      <SelectField
        label={t('Model from')}
        value={provider}
        onChange={event => setProvider(event.target.value as Provider)}
      >
        <option value="claude">{t('Claude, by Anthropic')}</option>
        <option value="compatible">{t('My own computer, or another service')}</option>
      </SelectField>
      {!isClaude && (
        <Field
          label={t('Address')}
          value={address}
          required
          type="url"
          autoComplete="off"
          placeholder={'http://192.168.1.20:11434/v1'}
          hint={t(
            'Of a program that answers like OpenAI, such as Ollama or LM Studio. It usually ends in /v1. From inside Docker, localhost is not your computer: use its address in your network.'
          )}
          onChange={event => setAddress(event.target.value)}
        />
      )}
      <Field
        key={provider}
        label={t('Model')}
        name="model"
        required
        maxLength={100}
        autoComplete="off"
        defaultValue={saved?.provider === provider ? saved.model : isClaude ? DEFAULT_MODEL : ''}
        hint={
          isClaude
            ? t('A smaller model costs less, and misses more.')
            : t('For photos and scans, choose one that can see pictures.')
        }
      />
      <Field
        label={t('API key')}
        name="key"
        type="password"
        required={isClaude && !keepsKey}
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        hint={
          keepsKey
            ? t('Leave it empty to keep the saved one.')
            : isClaude
              ? t('From the Claude Console. Every file that is read costs a little there. It is stored encrypted.')
              : t('Only if the program asks for one. It is stored encrypted.')
        }
      />
      <Problem error={save.error} />
      {save.isPending && (
        <p role="status">{t('Trying it with a made-up line. A model at home can take a few minutes.')}</p>
      )}
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={save.isPending}>
          {save.isPending ? t('Trying') : t('Try and save')}
        </Button>
        <Button onClick={onDone}>{t('Cancel')}</Button>
      </div>
    </form>
  );
}
