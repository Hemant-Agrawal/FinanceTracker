import type { HandoverContent, HandoverItem } from '@richebutler/contract';
import { ArrowLeft, HeartHandshake, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAnswerHandover, useHandover } from '@/data/api';
import { formatFullDay, toDay } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { kindOf } from '@/pages/bill-kinds';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';

export const dayOf = (moment: string) => formatFullDay(toDay(new Date(moment)));

/** Someone asks to read what this person wrote down. Also on the first page, because silence would open it. */
export function HandoverRequests() {
  const { data } = useHandover();
  const answer = useAnswerHandover();
  const waiting = data?.trustees.filter(item => item.state === 'waiting') ?? [];
  return waiting.map(item => (
    <section
      key={item.userId}
      aria-label={t('{name} asks to read your handover', { name: item.name })}
      className="mt-2 flex flex-wrap items-center gap-3 rounded-card border border-due bg-surface px-4 py-3"
    >
      <HeartHandshake size={20} aria-hidden="true" className="shrink-0 text-due" />
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{t('{name} asks to read your handover', { name: item.name })}</p>
        <p className="text-muted">
          {t('Without an answer from you, it opens on {day}.', { day: dayOf(item.opensAt!) })}
        </p>
        <Problem error={answer.error} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={answer.isPending}
          onClick={() => {
            if (window.confirm(t('Let {name} read your handover now?', { name: item.name }))) {
              answer.mutate({ userId: item.userId, allow: true });
            }
          }}
        >
          {t('Let them read it')}
        </Button>
        <Button
          look="main"
          disabled={answer.isPending}
          onClick={() => answer.mutate({ userId: item.userId, allow: false })}
        >
          {t('I am fine, say no')}
        </Button>
      </div>
    </section>
  ));
}

interface ReaderProps {
  data: HandoverContent;
  /** Shown above when it is only a preview. */
  note?: string;
  onBack: () => void;
}

/** All of it on one page, also for paper. */
export function Reader({ data, note, onBack }: ReaderProps) {
  const things = data.items.filter(item => (item.amount ?? 0) >= 0);
  const debts = data.items.filter(item => (item.amount ?? 0) < 0);
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Button look="quiet" className="-ml-2" onClick={onBack}>
          <ArrowLeft size={16} />
          {t('Back')}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer size={16} />
          {t('Print')}
        </Button>
      </div>
      <div>
        <h1 className="text-title font-bold">{t('Handover of {name}', { name: data.ownerName })}</h1>
        {note && <p className="no-print text-muted">{note}</p>}
      </div>
      {data.letter && (
        <Section title={t('Read this first')}>
          <p className="max-w-prose px-4 py-3 whitespace-pre-wrap">{data.letter}</p>
        </Section>
      )}
      {things.length > 0 && (
        <Section title={t('What there is')}>
          {things.map(item => (
            <Thing key={item.accountId ?? item.noteId} item={item} />
          ))}
        </Section>
      )}
      {debts.length > 0 && (
        <Section title={t('What is owed')}>
          {debts.map(item => (
            <Thing key={item.accountId ?? item.noteId} item={item} />
          ))}
        </Section>
      )}
      {data.payments.length > 0 && (
        <Section title={t('What goes on by itself')}>
          {data.payments.map((item, index) => (
            <div key={index} className="flex justify-between gap-3 px-4 py-2.5">
              <span>
                <span className="block font-semibold">{item.name}</span>
                <span className="block text-small text-muted">
                  {t('{kind} from {account}, next on {day}', {
                    kind: kindOf(item.kind).label,
                    account: item.account,
                    day: formatFullDay(item.nextDue),
                  })}
                </span>
              </span>
              {item.amount !== null && <Amount value={item.amount} className="shrink-0 font-semibold" />}
            </div>
          ))}
        </Section>
      )}
      {data.cards.length > 0 && (
        <Section title={t('Cards to cancel')}>
          {data.cards.map((item, index) => (
            <div key={index} className="flex justify-between gap-3 px-4 py-2.5">
              <span className="font-semibold">{item.label}</span>
              <span className="text-muted">
                {[item.network, item.ending && `•••• ${item.ending}`].filter(Boolean).join(' ')}
              </span>
            </div>
          ))}
        </Section>
      )}
    </div>
  );
}

function Thing({ item }: { item: HandoverItem }) {
  const { fields, bank } = item;
  const lines: [string, ReactNode][] = [
    [t('Bank'), item.provider],
    [t('Holder'), item.holder],
    [t('Family space'), item.spaceName],
    [t('Nominee'), item.nominee ?? (item.needsNominee ? t('None written down') : null)],
    [t('Account number'), bank?.accountNumber],
    [t('IFSC'), bank?.ifsc],
    [t('Branch'), bank?.branch],
    [t('Customer ID'), bank?.customerId],
    [t('Phone at the bank'), bank?.phone],
    [t('Matures on'), item.maturesOn && formatFullDay(item.maturesOn)],
    [t('Papers'), fields.papers],
    [t('Whom to call'), fields.contact],
    [t('Note'), fields.note],
  ];
  return (
    <div className="break-inside-avoid px-4 py-3">
      <div className="flex justify-between gap-3">
        <p className="font-semibold">{item.name}</p>
        {item.amount !== null && <Amount value={item.amount} format="total" className="shrink-0 font-semibold" />}
      </div>
      <dl className="mt-1 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {lines
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 break-words whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
      </dl>
      {item.parts.length > 0 && (
        <ul className="mt-1 text-small text-muted">
          {item.parts.map((part, index) => (
            <li key={index} className="flex justify-between gap-3">
              <span>{part.name}</span>
              {part.amount !== null && <Amount value={part.amount} className="shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const missingText = (count: number, all: number) =>
  count === 0
    ? t('Everything that can have a nominee has one written down.')
    : rich('{count} of {all} have no nominee written down.', {
        count: <strong className="text-ink">{count}</strong>,
        all,
      });
