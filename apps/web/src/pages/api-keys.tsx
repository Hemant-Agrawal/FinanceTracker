import { Split } from '@/ui/page';
import type { ApiAccess, ApiKey, NewApiKey } from '@richebutler/contract';
import { KeyRound, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAddApiKey, useApiKeys, useCurrentUser, useRemoveApiKey } from '@/data/api';
import { formatTime } from '@/lib/date';
import { NotFoundPage } from '@/pages/not-found';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { CopyField } from '@/ui/copy-field';
import { Dialog } from '@/ui/dialog';
import { FormButtons, TextChips } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

const ACCESS: Record<ApiAccess, string> = { read: t('Only read'), write: t('Read, and change transactions') };

/** Keys for a person's own scripts and tools. AI assistants have a page of their own. */
export function ApiKeysPage() {
  const { features } = useCurrentUser();
  const keys = useApiKeys();
  const [adding, setAdding] = useState(false);
  if (!features.api) return <NotFoundPage />;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('API keys')}</h1>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plus size={16} />
          {t('New key')}
        </Button>
      </div>
      <Split
        side={
          <>
            <p className="max-w-prose text-muted">
              {t(
                'For your own scripts and tools, such as a spreadsheet or home automation. A key works only in the spaces you choose, and never opens cards, logins or settings. AI assistants are connected on their own page.'
              )}
            </p>
            <p className="text-muted">
              {rich('Everything a program can ask for is described at {link}', {
                link: (
                  <a href="/api/v1/openapi.json" className="font-semibold text-accent underline underline-offset-4">
                    {'/api/v1/openapi.json'}
                  </a>
                ),
              })}
              {t(', in the OpenAPI format.')}
            </p>
          </>
        }
      >
        <Problem error={keys.error} />
        <Section title={t('Keys')}>
          {keys.isPending && <Skeleton inset count={2} />}
          {keys.data?.length === 0 && (
            <Message icon={KeyRound} title={t('No key yet')}>
              {t('Make one for each program, so you can remove a single one later.')}
            </Message>
          )}
          {keys.data?.map(item => (
            <KeyRow key={item.id} item={item} />
          ))}
        </Section>
      </Split>
      <Dialog title={t('New key')} open={adding} onOpenChange={setAdding}>
        <AddKey onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

function KeyRow({ item }: { item: ApiKey }) {
  const remove = useRemoveApiKey();
  const ask = () => {
    if (window.confirm(t('Remove {name}? Whatever uses it stops working now.', { name: item.name })))
      remove.mutate(item.id);
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {rich('{value}. Sees {join}. {word}', {
            value: ACCESS[item.access],
            join: item.spaces.join(', ') || t('no space any more'),
            word: item.lastUsedAt
              ? t('Last used {lastUsedAt}.', { lastUsedAt: formatTime(item.lastUsedAt) })
              : t('Not used yet.'),
          })}
        </p>
        <Problem error={remove.error} />
      </div>
      <Button small disabled={remove.isPending} aria-label={t('Remove {name}', { name: item.name })} onClick={ask}>
        {t('Remove')}
      </Button>
    </div>
  );
}

function AddKey({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const add = useAddApiKey();
  const [access, setAccess] = useState<ApiAccess>('read');
  const [chosen, setChosen] = useState(() => spaces.filter(item => item.kind === 'private').map(item => item.id));
  if (add.data) return <Created made={add.data} onDone={onDone} />;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    add.mutate({ name: String(new FormData(event.currentTarget).get('name')), access, spaceIds: chosen });
  };
  const toggle = (id: string) => setChosen(chosen.includes(id) ? chosen.filter(item => item !== id) : [...chosen, id]);
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label={t('Name')}
        name="name"
        required
        maxLength={80}
        autoComplete="off"
        placeholder={t('Such as Home Assistant')}
      />
      <TextChips
        legend={t('What it may do')}
        value={access}
        onChange={setAccess}
        options={[
          { value: 'read', label: ACCESS.read },
          { value: 'write', label: ACCESS.write },
        ]}
      />
      <fieldset>
        <legend className="mb-1.5 font-semibold">{t('Where')}</legend>
        <div className="flex flex-wrap gap-2">
          {spaces.map(item => (
            <Chip
              key={item.id}
              type="checkbox"
              name="space"
              checked={chosen.includes(item.id)}
              onChange={() => toggle(item.id)}
            >
              <span className="pl-2">{item.name}</span>
            </Chip>
          ))}
        </div>
      </fieldset>
      {access === 'write' && (
        <p className="text-small text-muted">{t('Its changes happen at once, without asking you first.')}</p>
      )}
      <Problem error={add.error} />
      <FormButtons label={t('Create key')} busy={add.isPending || chosen.length === 0} />
    </form>
  );
}

function Created({ made, onDone }: { made: NewApiKey; onDone: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <p>
        {rich('{strong} Anyone who has it can do what you just allowed.', {
          strong: <strong>{t('Copy the key now. It is not shown again.')}</strong>,
        })}
      </p>
      <CopyField
        label={t('Key')}
        value={made.token}
        hint={t('Goes into the Authorization header, after the word Bearer.')}
      />
      <CopyField label={t('Address')} value={made.url} hint={t('Every address of the API starts with this.')} />
      <CopyField
        label={t('To try it')}
        value={`curl -H "Authorization: Bearer ${made.token}" ${made.url}/accounts`}
        hint={t('Run this in a terminal.')}
      />
      <Button look="main" className="h-11" onClick={onDone}>
        {t('Done')}
      </Button>
    </div>
  );
}
