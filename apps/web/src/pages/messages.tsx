import { Split } from '@/ui/page';
import type { MessageKey } from '@richebutler/contract';
import { MessageSquareText, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAddMessageKey, useCurrentUser, useMessageKeys, useRemoveMessageKey } from '@/data/api';
import { formatTime } from '@/lib/date';
import { NotFoundPage } from '@/pages/not-found';
import { Button } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Dialog } from '@/ui/dialog';
import { FormButtons, TextChips } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

/** Phones that pass on the text messages banks send for each payment. */
export function MessagesPage() {
  const { features } = useCurrentUser();
  const keys = useMessageKeys();
  const [adding, setAdding] = useState(false);
  if (!features.messages) return <NotFoundPage />;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-title font-bold">{t('Bank messages')}</h1>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plus size={16} />
          {t('Add phone')}
        </Button>
      </div>
      <Split
        side={
          <>
            <p className="max-w-prose text-muted">
              {t(
                'Your bank sends a text message for each payment. Your phone can pass it on, and the payment is written down by itself. This server reads only the amount, shop, date and last digits, asks no outside service, and does not keep the message. Codes and offers are ignored.'
              )}
            </p>
            <p className="text-muted">
              {rich('New payments wait under {link}', {
                link: (
                  <Link to="/review" className="font-semibold text-accent underline underline-offset-4">
                    {t('To check')}
                  </Link>
                ),
              })}
              {t('. The first time, it asks which account the last digits belong to.')}
            </p>
          </>
        }
      >
        <Problem error={keys.error} />
        <Section title={t('Phones')}>
          {keys.isPending && <Skeleton inset count={2} />}
          {keys.data?.length === 0 && (
            <Message icon={MessageSquareText} title={t('No phone yet')}>
              {t('Add your phone, then follow the steps for iPhone or Android. It takes about five minutes.')}
            </Message>
          )}
          {keys.data?.map(item => (
            <KeyRow key={item.id} item={item} />
          ))}
        </Section>
      </Split>
      <Dialog title={t('Add phone')} open={adding} onOpenChange={setAdding}>
        <AddPhone onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

function KeyRow({ item }: { item: MessageKey }) {
  const remove = useRemoveMessageKey();
  const ask = () => {
    if (window.confirm(t('Remove {name}? Its messages are refused from now on.', { name: item.name })))
      remove.mutate(item.id);
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {item.lastUsedAt
            ? t('Last message {lastUsedAt}', { lastUsedAt: formatTime(item.lastUsedAt) })
            : t('No message yet')}
        </p>
        <Problem error={remove.error} />
      </div>
      <Button small disabled={remove.isPending} aria-label={t('Remove {name}', { name: item.name })} onClick={ask}>
        {t('Remove')}
      </Button>
    </div>
  );
}

const STEPS = {
  iphone: [
    t('Open Shortcuts, then Automation, and add a new one for Message.'),
    t('Choose “Message contains” and type “Rs”. Add a second one for “INR” later. Choose “Run immediately”.'),
    t('Add the action “Get contents of URL” and paste the address below.'),
    t(
      'Open its details: method POST, a header named Authorization with the key below, and as request body a JSON field named text with the “Message” of the automation.'
    ),
  ],
  android: [
    t('Install an automation app that can react to text messages and send web requests, such as MacroDroid.'),
    t('As trigger, choose a received message that contains “Rs” or “INR”.'),
    t(
      'As action, choose an HTTP request: method POST to the address below, content type text/plain, and the message text as body.'
    ),
    t('Add a header named Authorization with the key below.'),
  ],
};

function AddPhone({ onDone }: { onDone: () => void }) {
  const add = useAddMessageKey();
  const [kind, setKind] = useState<keyof typeof STEPS>('iphone');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    add.mutate(String(new FormData(event.currentTarget).get('name')));
  };
  if (!add.data) {
    return (
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t('Name')} name="name" required maxLength={80} autoComplete="off" defaultValue="My phone" />
        <p className="text-muted">{t('The phone gets a key that can only add payments. It cannot see anything.')}</p>
        <Problem error={add.error} />
        <FormButtons label={t('Continue')} busy={add.isPending} />
      </form>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <TextChips
        legend={t('Which phone?')}
        value={kind}
        onChange={setKind}
        options={[
          { value: 'iphone', label: 'iPhone' },
          { value: 'android', label: 'Android' },
        ]}
      />
      <ol className="list-decimal space-y-2 pl-5">
        {STEPS[kind].map(step => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <CopyField
        label={t('Address')}
        value={add.data.url}
        hint={t('Your phone has to reach this address, also away from home.')}
      />
      <CopyField
        label={t('Key for the Authorization header')}
        value={`Bearer ${add.data.token}`}
        hint={t('Shown only once.')}
      />
      <Button look="main" className="h-11" onClick={onDone}>
        {t('Done')}
      </Button>
    </div>
  );
}
