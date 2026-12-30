import { Column, Columns } from '@/ui/page';
import type { Handover, HandoverContent, HandoverFrom, HandoverItem, HandoverTrustee } from '@richebutler/contract';
import { ChevronRight, CircleCheck, Eye, FileHeart, HeartHandshake, Plus, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  useAnswerHandover,
  useAskHandover,
  useContacts,
  useCurrentUser,
  useHandover,
  useReadHandover,
  useRemoveHandoverNote,
  useRemoveTrustee,
  useSaveHandoverNote,
  useSaveHandoverPlan,
  useSaveTrustee,
  useTakeBackHandover,
} from '@/data/api';
import { t } from '@/lib/i18n';
import { ASSET_KINDS } from '@/pages/asset-parts';
import { dayOf, HandoverRequests, missingText, Reader } from '@/pages/handover-parts';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem, SelectField, TextArea } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { SwitchRow } from '@/ui/switch-row';

/** What the family needs to know when something happens, and who may read it then. */
export function HandoverPage() {
  const { features } = useCurrentUser();
  const { data, error } = useHandover();
  const read = useReadHandover();
  const [shown, setShown] = useState<{ content: HandoverContent; isPreview: boolean }>();
  if (!features.handover) return <NotFoundPage />;
  if (shown) {
    return (
      <Reader
        data={shown.content}
        note={shown.isPreview ? t('This is what the people you trust would see.') : undefined}
        onBack={() => setShown(undefined)}
      />
    );
  }
  const open = (ownerId: string | null) =>
    read.mutate(ownerId, { onSuccess: content => setShown({ content, isPreview: ownerId === null }) });
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-title font-bold">{t('Family handover')}</h1>
          <p className="max-w-prose text-muted">
            {t(
              'If something happens to you, your family finds here what there is, where the papers are, and whom to call.'
            )}
          </p>
        </div>
        <Button disabled={!data || read.isPending} onClick={() => open(null)}>
          <Eye size={16} />
          {t('What they would see')}
        </Button>
      </div>
      <Problem error={error ?? read.error} />
      <div className="empty:hidden">
        <HandoverRequests />
      </div>
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-80 rounded-card" />}
      {data && (
        <Columns>
          <Column>
            {data.from.length > 0 && <Others items={data.from} busy={read.isPending} onOpen={open} />}
            <Trustees data={data} />
            <Letter key={data.letter} data={data} />
          </Column>
          <Things items={data.items} />
        </Columns>
      )}
    </div>
  );
}

const WAITS = [7, 14, 30, 60, 90];
const waitText = (days: number) => t('{days} days', { days });

function Trustees({ data }: { data: Handover }) {
  const contacts = useContacts();
  const [form, setForm] = useState<{ item?: HandoverTrustee }>();
  const free = contacts.data?.filter(person => !data.trustees.some(item => item.userId === person.id)) ?? [];
  return (
    <Section
      title={t('People you trust')}
      action={
        data.trustees.length > 0 &&
        free.length > 0 && (
          <Button small onClick={() => setForm({})}>
            <Plus size={14} />
            {t('Add')}
          </Button>
        )
      }
    >
      {data.trustees.length === 0 && (
        <Message
          icon={HeartHandshake}
          title={t('Choose who may ask for it')}
          action={
            free.length > 0 && (
              <Button look="main" onClick={() => setForm({})}>
                {t('Choose someone')}
              </Button>
            )
          }
        >
          {t(
            'They see nothing now. When they ask, you are warned several times. Only if you do not answer for the whole time does it open.'
          )}{' '}
          {contacts.data?.length === 0 && t('Connect with someone under People first.')}
        </Message>
      )}
      {data.trustees.map(item => (
        <button
          key={item.userId}
          onClick={() => setForm({ item })}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover"
        >
          <Avatar name={item.name} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.name}</span>
            <span className={`block text-small ${item.state === 'idle' ? 'text-muted' : 'font-semibold text-due'}`}>
              {item.state === 'open'
                ? t('Can read it now')
                : item.state === 'waiting'
                  ? t('Has asked. Opens on {day}', { day: dayOf(item.opensAt!) })
                  : t('Has to wait {time} after asking', { time: waitText(item.waitDays) })}
            </span>
          </span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
        </button>
      ))}
      <Dialog
        title={form?.item?.name ?? t('Someone you trust')}
        open={form !== undefined}
        onOpenChange={next => !next && setForm(undefined)}
      >
        {form && <TrusteeForm item={form.item} people={free} onDone={() => setForm(undefined)} />}
      </Dialog>
    </Section>
  );
}

interface TrusteeFormProps {
  item?: HandoverTrustee;
  people: { id: string; name: string }[];
  onDone: () => void;
}

function TrusteeForm({ item, people, onDone }: TrusteeFormProps) {
  const save = useSaveTrustee();
  const remove = useRemoveTrustee();
  const answer = useAnswerHandover();
  const busy = save.isPending || remove.isPending || answer.isPending;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const userId = item?.userId ?? String(form.get('person'));
    save.mutate({ userId, waitDays: Number(form.get('wait')) }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {!item && (
        <SelectField label={t('Person')} name="person">
          {people.map(person => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </SelectField>
      )}
      <SelectField
        label={t('Opens after')}
        name="wait"
        defaultValue={item?.waitDays ?? 30}
        hint={t('You are warned at once, every week, and three days before. One tap says no.')}
      >
        {WAITS.map(days => (
          <option key={days} value={days}>
            {waitText(days)}
          </option>
        ))}
      </SelectField>
      <Problem error={save.error ?? remove.error ?? answer.error} />
      <FormButtons label={t('Save')} busy={busy} />
      {item && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          {item.state !== 'idle' && (
            <Button
              disabled={busy}
              onClick={() => answer.mutate({ userId: item.userId, allow: false }, { onSuccess: onDone })}
            >
              {item.state === 'open' ? t('Close it again') : t('Say no')}
            </Button>
          )}
          <Button
            className="text-loss"
            disabled={busy}
            onClick={() => remove.mutate(item.userId, { onSuccess: onDone })}
          >
            {t('Do not trust any more')}
          </Button>
        </div>
      )}
    </form>
  );
}

function Letter({ data }: { data: Handover }) {
  const save = useSaveHandoverPlan();
  const [letter, setLetter] = useState(data.letter);
  const [showAmounts, setShowAmounts] = useState(data.showAmounts);
  const isChanged = letter.trim() !== data.letter || showAmounts !== data.showAmounts;
  return (
    <Section title={t('What to do first')}>
      <div className="p-4">
        <TextArea
          label={t('Your words to them')}
          rows={4}
          maxLength={10_000}
          value={letter}
          onChange={event => setLetter(event.target.value)}
          placeholder={t('Such as whom to call, where the will is, and which insurance pays out.')}
          hint={t('Stored encrypted. Do not write passwords or PINs here.')}
        />
      </div>
      <SwitchRow
        label={t('Show what everything is worth')}
        description={t('Otherwise they only see what there is, and where.')}
        checked={showAmounts}
        onChange={setShowAmounts}
      />
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Button look="main" disabled={save.isPending} onClick={() => save.mutate({ letter, showAmounts })}>
          {isChanged || !data.checkedAt ? t('Save') : t('All of it is still right')}
        </Button>
        {data.checkedAt && (
          <span className="text-small text-muted">{t('Last checked on {day}', { day: dayOf(data.checkedAt) })}</span>
        )}
        <Problem error={save.error} />
      </div>
    </Section>
  );
}

function Things({ items }: { items: HandoverItem[] }) {
  const [opened, setOpened] = useState<{ item?: HandoverItem }>();
  const need = items.filter(item => item.needsNominee);
  const missing = need.filter(item => !item.nominee).length;
  return (
    <Section
      title={t('What there is')}
      action={
        <Button small onClick={() => setOpened({})}>
          <Plus size={14} />
          {t('Add something else')}
        </Button>
      }
    >
      <p className="px-4 py-3 text-muted">
        {need.length > 0 && missingText(missing, need.length)}{' '}
        {t(
          'Your accounts are here by themselves. Add what is not in the app, such as a locker, a will or term insurance.'
        )}
      </p>
      {items.map(item => (
        <button
          key={item.accountId ?? item.noteId}
          onClick={() => setOpened({ item })}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover"
        >
          <Status item={item} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.name}</span>
            <span className="block truncate text-small text-muted">
              {[
                item.assetKind && ASSET_KINDS[item.assetKind].label,
                item.nominee
                  ? t('Nominee: {nominee}', { nominee: item.nominee })
                  : item.needsNominee && t('No nominee yet'),
                item.fields.papers,
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
          </span>
          {item.amount !== null && <Amount value={item.amount} format="total" className="shrink-0" />}
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
        </button>
      ))}
      <Dialog
        title={opened?.item?.name ?? t('Add something else')}
        open={opened !== undefined}
        onOpenChange={next => !next && setOpened(undefined)}
      >
        {opened && <NoteForm item={opened.item} onDone={() => setOpened(undefined)} />}
      </Dialog>
    </Section>
  );
}

function Status({ item }: { item: HandoverItem }) {
  if (item.needsNominee && !item.nominee) {
    return <TriangleAlert size={18} aria-hidden="true" className="shrink-0 text-due" />;
  }
  const isNoted = item.noteId !== null || item.nominee !== null;
  return isNoted ? (
    <CircleCheck size={18} aria-hidden="true" className="shrink-0 text-gain" />
  ) : (
    <FileHeart size={18} aria-hidden="true" className="shrink-0 text-muted" />
  );
}

function NoteForm({ item, onDone }: { item?: HandoverItem; onDone: () => void }) {
  const save = useSaveHandoverNote();
  const remove = useRemoveHandoverNote();
  const busy = save.isPending || remove.isPending;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '');
    save.mutate(
      {
        id: item?.noteId ?? null,
        accountId: item?.accountId ?? null,
        title: text('title'),
        fields: { nominee: text('nominee'), papers: text('papers'), contact: text('contact'), note: text('note') },
      },
      { onSuccess: onDone }
    );
  };
  const fields = item?.fields;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {!item?.accountId && (
        <Field
          label={t('What is it?')}
          name="title"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={item?.name}
          placeholder={t('Such as Bank locker or Will')}
        />
      )}
      {(!item?.accountId || item.needsNominee) && (
        <Field
          label={t('Nominee')}
          name="nominee"
          maxLength={120}
          autoComplete="off"
          defaultValue={fields?.nominee}
          placeholder={item?.nominee ?? ''}
          hint={t('Who is registered with the bank. Writing it here does not change it there.')}
        />
      )}
      <TextArea
        label={t('Where are the papers?')}
        name="papers"
        rows={2}
        maxLength={1000}
        defaultValue={fields?.papers}
        placeholder={t('Such as Blue folder in the bedroom cupboard')}
      />
      <TextArea label={t('Whom to call')} name="contact" rows={2} maxLength={1000} defaultValue={fields?.contact} />
      <TextArea label={t('Note')} name="note" rows={2} maxLength={1000} defaultValue={fields?.note} />
      <Problem error={save.error ?? remove.error} />
      <FormButtons label={t('Save')} busy={busy} />
      {item?.noteId && (
        <Button
          className="self-start text-loss"
          disabled={busy}
          onClick={() => remove.mutate(item.noteId!, { onSuccess: onDone })}
        >
          {t('Delete')}
        </Button>
      )}
    </form>
  );
}

interface OthersProps {
  items: HandoverFrom[];
  busy: boolean;
  onOpen: (ownerId: string) => void;
}

function Others({ items, busy, onOpen }: OthersProps) {
  const ask = useAskHandover();
  const takeBack = useTakeBackHandover();
  const isBusy = busy || ask.isPending || takeBack.isPending;
  const sentence = (item: HandoverFrom) => {
    if (item.state === 'open') return t('It is open for you. Every look is written down.');
    if (item.state === 'waiting')
      return t('You asked. It opens on {day}, unless they say no.', { day: dayOf(item.opensAt!) });
    if (item.askAgainAt) return t('They said no. You can ask again on {day}.', { day: dayOf(item.askAgainAt) });
    return t('Only ask when something happened to them. It opens after {time} without an answer.', {
      time: waitText(item.waitDays),
    });
  };
  return (
    <Section title={t('They trust you')}>
      {(ask.error ?? takeBack.error) && (
        <div className="px-4 py-3">
          <Problem error={ask.error ?? takeBack.error} />
        </div>
      )}
      {items.map(item => (
        <div key={item.ownerId} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
          <Avatar name={item.ownerName} />
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate font-semibold">{item.ownerName}</p>
            <p className="text-small text-muted">{sentence(item)}</p>
          </div>
          {item.state === 'open' && (
            <Button look="main" disabled={isBusy} onClick={() => onOpen(item.ownerId)}>
              {t('Read it')}
            </Button>
          )}
          {item.state === 'waiting' && (
            <Button disabled={isBusy} onClick={() => takeBack.mutate(item.ownerId)}>
              {t('Take back')}
            </Button>
          )}
          {item.state === 'idle' && (
            <Button
              disabled={isBusy || item.askAgainAt !== null}
              onClick={() => {
                const question = t('Ask to read the handover of {name}? They are told at once, and by email.', {
                  name: item.ownerName,
                });
                if (window.confirm(question)) ask.mutate(item.ownerId);
              }}
            >
              {t('Ask to read it')}
            </Button>
          )}
        </div>
      ))}
    </Section>
  );
}
