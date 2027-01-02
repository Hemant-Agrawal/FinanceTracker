import type { Account, NewStatementAccount, StatementPlace } from '@richebutler/contract';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCurrentUser } from '@/data/api';
import { t } from '@/lib/i18n';
import { nameFor, type Recognised } from '@/lib/statement-kind';
import { spaceTitle } from '@/lib/wording';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { Section } from '@/ui/section';

/** Where a statement goes: an account that is there, or one that the import makes. */
export interface StatementAccount extends Pick<Account, 'name' | 'spaceId' | 'balance' | 'foreign'> {
  /** Null for a new one. */
  id: string | null;
  kind: Account['kind'];
}

/** What to send. The server makes a new one together with its rows, so nothing is there before the import. */
export const statementPlace = ({ id, name, spaceId, kind }: StatementAccount): StatementPlace =>
  id === null ? { newAccount: { name, spaceId, kind: kind === 'card' ? 'card' : 'bank' } } : { accountId: id };

const NEW = 'new';

interface AskAccountProps {
  fileName: string;
  /** Not set when they want another account than the one that was found. */
  found: Recognised | undefined;
  accounts: Account[];
  onChoose: (account: StatementAccount) => void;
  onCancel: () => void;
}

/** Asks which account a file is for, and offers to make one that is not there yet. */
export function AskAccount({ fileName, found, accounts, onChoose, onCancel }: AskAccountProps) {
  const spaces = useCurrentUser()
    .spaces.filter(item => item.role !== 'viewer' && item.kind !== 'group')
    .toSorted((a, b) => Number(a.kind !== 'private') - Number(b.kind !== 'private'));
  const [id, setId] = useState(accounts.length === 0 ? NEW : '');
  const [name, setName] = useState(found ? nameFor(found) : '');
  const [kind, setKind] = useState<NewStatementAccount['kind']>(found?.isCard ? 'card' : 'bank');
  const [spaceId, setSpaceId] = useState(spaces[0]?.id ?? '');
  const [problem, setProblem] = useState<string>();
  const what = found?.bank && [found.bank, ...found.endings.slice(0, 1)].join(' ');

  const submit = () => {
    const account = accounts.find(item => item.id === id);
    if (account) return onChoose(account);
    const wanted = name.trim();
    if (!wanted) return setProblem(t('Enter a name.'));
    if (accounts.some(item => item.spaceId === spaceId && item.name === wanted)) {
      return setProblem(t('This space already has an account called {v1}.', { v1: wanted }));
    }
    onChoose({ id: null, name: wanted, kind, spaceId, balance: 0, foreign: null });
  };

  return (
    <Section title={t('Which account is it for?')}>
      <form
        className="flex flex-col items-start gap-4 px-4 py-4"
        onSubmit={event => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="max-w-prose wrap-anywhere">
          <strong>{fileName}</strong>
          {what && `: ${found.isCard ? t('looks like a card, {what}.', { what }) : t('looks like {what}.', { what })}`}
        </p>
        {accounts.length > 0 && (
          <div className="w-full max-w-96">
            <SelectField label={t('Account')} value={id} required onChange={event => setId(event.target.value)}>
              <option value="">{t('Choose an account')}</option>
              <option value={NEW}>{t('Create a new account')}</option>
              {accounts.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name} ({spaceTitle(item.spaceName)})
                </option>
              ))}
            </SelectField>
          </div>
        )}
        {id === NEW ? (
          <div className="flex w-full max-w-96 flex-col gap-4">
            <p>{t('This account is not in the app yet. It is created together with the rows you import.')}</p>
            <Field
              label={t('Name')}
              value={name}
              required
              maxLength={80}
              hint={t('With the bank and the last digits in it, the next statement finds it by itself.')}
              onChange={event => setName(event.target.value)}
            />
            <SelectField label={t('Kind')} value={kind} onChange={event => setKind(event.target.value as typeof kind)}>
              <option value="bank">{t('Bank account')}</option>
              <option value="card">{t('Credit card')}</option>
            </SelectField>
            {spaces.length > 1 && (
              <SelectField label={t('Space')} value={spaceId} onChange={event => setSpaceId(event.target.value)}>
                {spaces.map(item => (
                  <option key={item.id} value={item.id}>
                    {spaceTitle(item.name)}
                  </option>
                ))}
              </SelectField>
            )}
            <Problem error={problem} />
          </div>
        ) : (
          <p className="text-small text-muted">
            {t(
              'To have it found next time, put the name of the bank into the name of the account, or add its last digits on the page of the account.'
            )}{' '}
            <Link to="/accounts" className="font-semibold text-accent underline underline-offset-4">
              {t('Go to Accounts')}
            </Link>
          </p>
        )}
        <div className="flex gap-2">
          <Button look="main" type="submit">
            {t('Continue')}
          </Button>
          <Button onClick={onCancel}>{t('Cancel')}</Button>
        </div>
      </form>
    </Section>
  );
}
