import { Column, Columns } from '@/ui/page';
import type { AiAccess, AiConnection, NewAiConnection } from '@richebutler/contract';
import { CircleCheck, Plus, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAiRequests, useAssistants, useConnectAssistant, useCurrentUser, useDisconnectAssistant } from '@/data/api';
import { formatTime } from '@/lib/date';
import { NotFoundPage } from '@/pages/not-found';
import { RequestCard } from '@/pages/request-card';
import { Button } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

const ACCESS: { value: AiAccess; label: string; description: string }[] = [
  {
    value: 'read',
    label: t('Only look'),
    description: t('Answers questions about your money. Cannot change anything.'),
  },
  {
    value: 'propose',
    label: t('Ask before every change'),
    description: t('Each change waits here until you approve it.'),
  },
  {
    value: 'mixed',
    label: t('Do small things directly'),
    description: t(
      'Adds single transactions and changes names or categories in your private space. You can undo them. Everything else waits for you.'
    ),
  },
];

export function AssistantsPage() {
  const { features } = useCurrentUser();
  const connections = useAssistants();
  const requests = useAiRequests();
  const [connecting, setConnecting] = useState(false);
  if (!features.ai) return <NotFoundPage />;
  const waiting = requests.data?.filter(item => item.status === 'pending') ?? [];
  const past = requests.data?.filter(item => item.status !== 'pending') ?? [];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('AI assistants')}</h1>
        <Button look="main" onClick={() => setConnecting(true)}>
          <Plus size={16} />
          {t('Connect')}
        </Button>
      </div>
      <Problem error={connections.error ?? requests.error} />
      <Columns>
        <Column>
          <Section title={t('Waiting for you')}>
            {requests.isPending && <Skeleton inset count={2} />}
            {requests.data && waiting.length === 0 && (
              <Message icon={CircleCheck} title={t('Nothing is waiting')}>
                {t('Changes that need your approval show up here.')}
              </Message>
            )}
            {waiting.map(item => (
              <RequestCard key={item.id} request={item} />
            ))}
          </Section>
          <Section title={t('Connected')}>
            {connections.isPending && <Skeleton inset count={2} />}
            {connections.data?.length === 0 && (
              <Message icon={Sparkles} title={t('No assistant connected')}>
                {t('Connect Claude to ask about your spending, or to write down what you spent by telling it.')}
              </Message>
            )}
            {connections.data?.map(item => (
              <ConnectionRow key={item.id} item={item} />
            ))}
          </Section>
        </Column>
        {past.length > 0 && (
          <Section title={t('Last 30 days')}>
            {past.map(item => (
              <RequestCard key={item.id} request={item} />
            ))}
          </Section>
        )}
      </Columns>
      <Dialog title={t('Connect an assistant')} open={connecting} onOpenChange={setConnecting}>
        <ConnectForm onDone={() => setConnecting(false)} />
      </Dialog>
    </div>
  );
}

function ConnectionRow({ item }: { item: AiConnection }) {
  const disconnect = useDisconnectAssistant();
  const access = ACCESS.find(option => option.value === item.access)!;
  const ask = () => {
    if (
      window.confirm(
        t('Disconnect {name}? It loses access now, and what it is waiting for is turned down.', { name: item.name })
      )
    ) {
      disconnect.mutate(item.id);
    }
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {rich('{label}. Sees {join}. {word}', {
            label: access.label,
            join: item.spaces.join(', ') || t('no space any more'),
            word: item.lastUsedAt
              ? t('Last used {lastUsedAt}.', { lastUsedAt: formatTime(item.lastUsedAt) })
              : t('Not used yet.'),
          })}
        </p>
        <Problem error={disconnect.error} />
      </div>
      <Button
        small
        disabled={disconnect.isPending}
        aria-label={t('Disconnect {name}', { name: item.name })}
        onClick={ask}
      >
        {t('Disconnect')}
      </Button>
    </div>
  );
}

function ConnectForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const connect = useConnectAssistant();
  const [access, setAccess] = useState<AiAccess>('read');
  const [chosen, setChosen] = useState(() => spaces.filter(item => item.kind === 'private').map(item => item.id));

  if (connect.data) return <Connected connection={connect.data} onDone={onDone} />;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name'));
    connect.mutate({ name, access, spaceIds: chosen });
  };
  const toggle = (id: string) => setChosen(chosen.includes(id) ? chosen.filter(item => item !== id) : [...chosen, id]);

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label={t('Name')} name="name" required maxLength={80} autoComplete="off" defaultValue="Claude" />
      <fieldset>
        <legend className="mb-1 font-semibold">{t('What it may do')}</legend>
        {ACCESS.map(option => (
          <label key={option.value} className="flex items-start gap-3 py-1.5">
            <input
              type="radio"
              name="access"
              checked={access === option.value}
              onChange={() => setAccess(option.value)}
              className="mt-0.5 size-4 shrink-0 accent-(--accent)"
            />
            <span>
              <span className="block font-medium">{option.label}</span>
              <span className="block text-small text-muted">{option.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-semibold">{t('What it may see')}</legend>
        {spaces.map(item => (
          <label key={item.id} className="flex min-h-8 items-center gap-3 wrap-anywhere">
            <input
              type="checkbox"
              checked={chosen.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="size-4 shrink-0 accent-(--accent)"
            />
            {item.name}
          </label>
        ))}
      </fieldset>
      <p className="text-small text-muted">
        {t(
          'What the assistant reads is sent to the company that runs it, such as Anthropic for Claude. This app cannot control what happens to it there.'
        )}
      </p>
      <Problem error={connect.error} />
      <Button type="submit" look="main" disabled={connect.isPending || chosen.length === 0}>
        {t('Create connection')}
      </Button>
    </form>
  );
}

function Connected({ connection, onDone }: { connection: NewAiConnection; onDone: () => void }) {
  const header = `Bearer ${connection.token}`;
  const isPublic = connection.url.startsWith('https://');
  return (
    <div className="flex flex-col gap-4">
      <p>
        {rich('{strong} Anyone who has it can do what you just allowed.', {
          strong: <strong>{t('Copy these now. The access key is not shown again.')}</strong>,
        })}
      </p>
      <CopyField label={t('Address')} value={connection.url} hint={t('The MCP server URL of this app.')} />
      <CopyField
        label={t('Access key')}
        value={header}
        hint={t('The value of the authorization header, including the word Bearer.')}
      />
      <div>
        <h3 className="font-semibold">{t('In the Claude app')}</h3>
        {isPublic ? (
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-muted">
            <li>{t('Open Settings, then Connectors, and add a custom connector.')}</li>
            <li>{t('Paste the address. If asked how to sign in, choose no sign-in.')}</li>
            <li>{t('Under request headers, choose authorization and paste the access key.')}</li>
          </ol>
        ) : (
          <p className="mt-1 text-muted">
            {t(
              'Claude on the web and phone connects over the internet, so this server first needs a public https address. Claude Code on this computer works without one.'
            )}
          </p>
        )}
      </div>
      <CopyField
        label={t('In Claude Code')}
        value={`claude mcp add --transport http richebutler ${connection.url} --header "Authorization: ${header}"`}
        hint={t('Run this in a terminal.')}
      />
      <Button look="main" onClick={onDone}>
        {t('Done')}
      </Button>
    </div>
  );
}
