import type { MessageKey } from '@financetracker/contract';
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

/** Phones that pass on the text messages banks send for each payment. */
export function MessagesPage() {
  const { features } = useCurrentUser();
  const keys = useMessageKeys();
  const [adding, setAdding] = useState(false);
  if (!features.messages) return <NotFoundPage />;
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Bank messages</h1>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plus size={16} />
          Add phone
        </Button>
      </div>
      <p className="max-w-prose text-muted">
        Your bank sends a text message for each payment. Your phone can pass it on, and the payment is written down by
        itself. This server reads only the amount, shop, date and last digits, asks no outside service, and does not
        keep the message. Codes and offers are ignored.
      </p>
      <Problem error={keys.error} />
      <Section title="Phones">
        {keys.data?.length === 0 && (
          <Message icon={MessageSquareText} title="No phone yet">
            Add your phone, then follow the steps for iPhone or Android. It takes about five minutes.
          </Message>
        )}
        {keys.data?.map(item => (
          <KeyRow key={item.id} item={item} />
        ))}
      </Section>
      <p className="text-muted">
        New payments wait under{' '}
        <Link to="/review" className="font-semibold text-accent underline underline-offset-4">
          To check
        </Link>
        . The first time, it asks which account the last digits belong to.
      </p>
      <Dialog title="Add phone" open={adding} onOpenChange={setAdding}>
        <AddPhone onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

function KeyRow({ item }: { item: MessageKey }) {
  const remove = useRemoveMessageKey();
  const ask = () => {
    if (window.confirm(`Remove ${item.name}? Its messages are refused from now on.`)) remove.mutate(item.id);
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {item.lastUsedAt ? `Last message ${formatTime(item.lastUsedAt)}` : 'No message yet'}
        </p>
        <Problem error={remove.error} />
      </div>
      <Button small disabled={remove.isPending} aria-label={`Remove ${item.name}`} onClick={ask}>
        Remove
      </Button>
    </div>
  );
}

const STEPS = {
  iphone: [
    'Open Shortcuts, then Automation, and add a new one for Message.',
    'Choose “Message contains” and type “Rs”. Add a second one for “INR” later. Choose “Run immediately”.',
    'Add the action “Get contents of URL” and paste the address below.',
    'Open its details: method POST, a header named Authorization with the key below, and as request body a JSON field named text with the “Message” of the automation.',
  ],
  android: [
    'Install an automation app that can react to text messages and send web requests, such as MacroDroid.',
    'As trigger, choose a received message that contains “Rs” or “INR”.',
    'As action, choose an HTTP request: method POST to the address below, content type text/plain, and the message text as body.',
    'Add a header named Authorization with the key below.',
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
        <Field label="Name" name="name" required maxLength={80} autoComplete="off" defaultValue="My phone" />
        <p className="text-muted">The phone gets a key that can only add payments. It cannot see anything.</p>
        <Problem error={add.error} />
        <FormButtons label="Continue" busy={add.isPending} />
      </form>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <TextChips
        legend="Which phone?"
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
        label="Address"
        value={add.data.url}
        hint="Your phone has to reach this address, also away from home."
      />
      <CopyField label="Key for the Authorization header" value={`Bearer ${add.data.token}`} hint="Shown only once." />
      <Button look="main" className="h-11" onClick={onDone}>
        Done
      </Button>
    </div>
  );
}
