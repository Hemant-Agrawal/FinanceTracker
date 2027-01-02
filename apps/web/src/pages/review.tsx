import type { MailedStatement, StatementDoubt, Transaction, WaitingMessage } from '@richebutler/contract';
import { AccountLink } from '@/ui/account-link';
import { Check, CircleCheck, FileText, Settings2, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useCategories,
  useCloseMailedStatement,
  useConfirmAll,
  useConfirmReview,
  useCurrentUser,
  useIgnoreMessage,
  useMailedStatements,
  usePlaceMessage,
  useTransactions,
  useWaitingMessages,
} from '@/data/api';
import { kindOf } from '@/data/mailed-statements';
import { formatDay, formatTime } from '@/lib/date';
import { accountOf, spaceTitle, categoryTitle } from '@/lib/wording';
import { Amount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';

const SHOWN = 50;
const BOX = 'h-(--control-h) rounded-control border border-field-line bg-surface px-2 max-md:text-base';

/** What came in by itself and was not sure. One look each, and a rule makes sure it is not asked again. */
export function ReviewPage() {
  const messages = useWaitingMessages();
  const { features } = useCurrentUser();
  const statements = useMailedStatements(true);
  const all = useConfirmAll();
  const { data, error } = useTransactions({
    space: 'all',
    search: '',
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: SHOWN,
    review: true,
  });
  const rows = data?.rows.filter(row => row.canEdit) ?? [];
  const held = messages.data?.filter(item => item.doubt) ?? [];
  const unplaced = messages.data?.filter(item => !item.doubt) ?? [];
  const isDone = data && messages.data && rows.length + messages.data.length + (statements.data?.length ?? 0) === 0;
  const ask = () => {
    if (window.confirm(t('Are all {total} right as they are?', { total: data!.total }))) all.mutate('all');
  };
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('To check')}</h1>
        <Link to="/rules" className={LINK_BUTTON}>
          <Settings2 size={16} aria-hidden="true" />
          {t('Rules')}
        </Link>
      </div>
      <Problem error={error ?? messages.error ?? statements.error ?? all.error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {isDone && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={CircleCheck}
            title={t('Nothing to check')}
            action={
              <div className="flex flex-wrap gap-2">
                <Link to="/import" className={LINK_BUTTON}>
                  {t('Import a statement')}
                </Link>
                <Link to="/messages" className={LINK_BUTTON}>
                  {t('Set up bank messages')}
                </Link>
                {features.gmail && (
                  <Link to="/gmail" className={LINK_BUTTON}>
                    {t('Set up bank mail')}
                  </Link>
                )}
              </div>
            }
          >
            {t('Payments from statements and bank messages that the app was not sure about wait here.')}
          </Message>
        </div>
      )}
      {statements.data && statements.data.length > 0 && (
        <Section title={t('Investment statements from your mail')} columns>
          {statements.data.map(item => (
            <StatementRow key={item.id} item={item} />
          ))}
        </Section>
      )}
      {held.length > 0 && (
        <Section title={t('Should these be added?')} columns>
          {held.map(item => (
            <MessageRow key={item.id} item={item} />
          ))}
        </Section>
      )}
      {unplaced.length > 0 && (
        <Section title={t('Which account was it?')} columns>
          {unplaced.map(item => (
            <MessageRow key={item.id} item={item} />
          ))}
        </Section>
      )}
      {rows.length > 0 && (
        <Section
          columns
          title={data!.total === 1 ? t('Is this right?') : t('Are these {total} right?', { total: data!.total })}
          action={
            data!.total > 1 && (
              <Button small disabled={all.isPending} onClick={ask}>
                {t('All are right')}
              </Button>
            )
          }
        >
          {rows.map(row => (
            <ReviewRow key={row.id} row={row} />
          ))}
        </Section>
      )}
    </div>
  );
}

function ReviewRow({ row }: { row: Transaction }) {
  const confirm = useConfirmReview();
  const categories = useCategories(row.spaceId);
  const [category, setCategory] = useState(row.category);
  const [always, setAlways] = useState(false);
  const names = categories.data?.[row.type === 'income' ? 'income' : 'expense'] ?? [];
  const hasCategory = (row.type === 'expense' || row.type === 'income') && !row.parts && !row.refundOf;
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start gap-3">
        <CategoryIcon name={hasCategory ? category : ''} spaceId={row.spaceId} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{row.description}</p>
          <p className="text-small break-words text-muted">
            {formatDay(row.date)}, <AccountLink id={row.accountId}>{accountOf(row)}</AccountLink>
            {row.bankText && row.bankText !== row.description && `, “${row.bankText}”`}
          </p>
        </div>
        <Amount value={row.amount} foreign={row.foreign} format="signed" className="shrink-0 font-semibold" />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:pl-12">
        {hasCategory && (
          <select
            aria-label={t('Category for {description}', { description: row.description })}
            value={category}
            onChange={event => setCategory(event.target.value)}
            className={`${BOX} min-w-0 flex-1 basis-40`}
          >
            {[...new Set([...names, category])].map(name => (
              <option key={name} value={name}>
                {categoryTitle(name)}
              </option>
            ))}
          </select>
        )}
        <Button
          look="main"
          disabled={confirm.isPending}
          aria-label={t('{description} is right', { description: row.description })}
          onClick={() =>
            confirm.mutate({
              id: row.id,
              ...(hasCategory && { category }),
              ...(always && { always: row.description }),
            })
          }
        >
          <Check size={16} />
          {t('Right')}
        </Button>
      </div>
      {hasCategory && (
        <label className="flex min-h-6 cursor-pointer items-center gap-2.5 text-small sm:pl-12">
          <input
            type="checkbox"
            checked={always}
            onChange={event => setAlways(event.target.checked)}
            className="size-4 shrink-0 accent-(--accent)"
          />
          {rich('Always put “{description}” into {category}', {
            description: row.description,
            category: categoryTitle(category),
          })}
        </label>
      )}
      <Problem error={confirm.error} />
    </div>
  );
}

const STATEMENT_DOUBTS: Record<StatementDoubt, string> = {
  sender: t('It could not be confirmed who sent it. Compare the address with an earlier one first.'),
  account: t('Choose which account it goes into.'),
  new: t('It has something that was not here before.'),
  gone: t('Something that is here is missing in it.'),
  differs: t('Its numbers do not fit what is here.'),
  unread: t('A part of it could not be read.'),
};

function StatementRow({ item }: { item: MailedStatement }) {
  const close = useCloseMailedStatement();
  const page = kindOf(item) === 'demat' ? 'demat' : 'statement';
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start gap-3">
        <FileText size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
        <div className="min-w-0">
          <p className="font-semibold">{t('CAS from {sender}', { sender: item.sender })}</p>
          <p className="text-small text-muted">{formatTime(item.receivedAt)}</p>
          {item.status === 'found' && <p className="text-small">{t('It has not been opened yet.')}</p>}
          {item.status === 'held' && item.doubts.length === 0 && (
            <p className="text-small">{t('It fits what is here. Open it to see what changes, then import it.')}</p>
          )}
          {item.doubts.map(doubt => (
            <p key={doubt} className="text-small text-due">
              {STATEMENT_DOUBTS[doubt]}
            </p>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to={`/investments/${page}?mail=${item.id}`} className={LINK_BUTTON}>
          {t('Open it')}
        </Link>
        <Button disabled={close.isPending} onClick={() => close.mutate({ id: item.id, imported: false })}>
          <X size={16} />
          {t('Leave out')}
        </Button>
      </div>
      <Problem error={close.error} />
    </div>
  );
}

const DOUBTS: Record<NonNullable<WaitingMessage['doubt']>, string> = {
  sender: t('It could not be confirmed that this mail is from your bank. Look in the app of your bank first.'),
  repeat: t('Another mail named the same amount on this day. It may be the same payment.'),
  large: t('This is far more than you usually pay from this account.'),
};

function MessageRow({ item }: { item: WaitingMessage }) {
  const accounts = useAccounts('all');
  const place = usePlaceMessage();
  const ignore = useIgnoreMessage();
  const usable =
    accounts.data?.filter(
      account =>
        account.canEdit &&
        !account.foreign &&
        !account.holds &&
        ['bank', 'card', 'cash', 'other'].includes(account.kind)
    ) ?? [];
  const [accountId, setAccountId] = useState(item.accountId ?? '');
  const busy = place.isPending || ignore.isPending;
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{item.payee}</p>
          <p className="text-small text-muted">
            {formatDay(item.date)},{' '}
            {item.ending
              ? t('account or card ending {ending}', { ending: item.ending })
              : t('the message named no account')}
          </p>
        </div>
        <Amount value={item.amount} format="signed" className="shrink-0 font-semibold" />
      </div>
      {item.doubt && (
        <p className="flex items-start gap-2 text-small">
          <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
          {DOUBTS[item.doubt]}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t('Account for {payee}', { payee: item.payee })}
          value={accountId}
          onChange={event => setAccountId(event.target.value)}
          className={`${BOX} min-w-0 flex-1 basis-40`}
        >
          <option value="">{t('Choose the account')}</option>
          {usable.map(account => (
            <option key={account.id} value={account.id}>
              {account.name} ({spaceTitle(account.spaceName)})
            </option>
          ))}
        </select>
        <Button look="main" disabled={busy || !accountId} onClick={() => place.mutate({ id: item.id, accountId })}>
          {item.doubt ? t('Add it') : t('Save')}
        </Button>
        <Button disabled={busy} onClick={() => ignore.mutate(item.id)}>
          <X size={16} />
          {t('Leave out')}
        </Button>
      </div>
      {item.ending && accountId && accountId !== item.accountId && (
        <p className="text-small text-muted">
          {rich('Messages about {ending} go there by themselves from now on.', { ending: item.ending })}
        </p>
      )}
      <Problem error={accounts.error ?? place.error ?? ignore.error} />
    </div>
  );
}
