import type { Account, Broker, BrokerConnection, BrokerReading } from '@richebutler/contract';
import { Plug, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useAccounts,
  useBrokerLogin,
  useBrokers,
  useConnectBroker,
  useCurrentUser,
  useDisconnectBroker,
  useImportBroker,
  usePreviewBroker,
  useReadBroker,
  useUndoHoldings,
} from '@/data/api';
import { formatFullDay, formatTime } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { CountedChanges, Imported, NoAccount, plural, STATUS } from '@/pages/demat';
import { unitsText } from '@/pages/import-summary';
import { NotFoundPage } from '@/pages/not-found';
import { Button } from '@/ui/button';
import { CopyField } from '@/ui/copy-field';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';

const LINK = 'font-semibold text-accent underline underline-offset-4';

interface BrokerInfo {
  name: string;
  /** Where people get their key or token. */
  site: string;
  /** login: they log in at the broker each time. approve: they allow it there. token: they copy one from there. */
  access: 'login' | 'approve' | 'token';
  steps: string;
}

const BROKERS: Record<Broker, BrokerInfo> = {
  zerodha: {
    name: 'Zerodha',
    site: 'https://developers.kite.trade',
    access: 'login',
    steps: t('Create an app of the type Personal, which is free. Enter the address below as its redirect URL.'),
  },
  upstox: {
    name: 'Upstox',
    site: 'https://account.upstox.com/developer/apps',
    access: 'login',
    steps: t('Create an app, which is free. Enter the address below as its redirect URL.'),
  },
  groww: {
    name: 'Groww',
    site: 'https://groww.in/trade-api/api-keys',
    access: 'approve',
    steps: t('This needs the paid API subscription of Groww. Create an API key with a secret, not one with TOTP.'),
  },
  indmoney: {
    name: 'INDmoney',
    site: 'https://www.indstocks.com/app/api-trading/access-tokens',
    access: 'token',
    steps: t('This is free. Nothing is saved here: you copy a new access token from INDstocks for each update.'),
  },
};

const PENDING = 'broker-login';
interface Pending {
  id: string;
  state: string;
}

/** What a broker added to the address when it sent the person back. Counts only for a login that was begun here. */
function readAnswer(): { id: string; pass: string } | { problem: string } | null {
  const query = new URLSearchParams(window.location.search);
  if (query.size === 0) return null;
  const pass = query.get('request_token') ?? query.get('code');
  const saved = sessionStorage.getItem(PENDING);
  const pending = saved ? (JSON.parse(saved) as Pending) : null;
  if (!pass || !pending || query.get('state') !== pending.state) {
    return { problem: t('The login at your broker was not finished. Choose Update to try again.') };
  }
  return { id: pending.id, pass };
}

export function BrokersPage() {
  const { features } = useCurrentUser();
  if (!features.investments || !features.brokers) return <NotFoundPage />;
  return <Brokers />;
}

function Brokers() {
  const navigate = useNavigate();
  const brokers = useBrokers();
  const accounts = useAccounts('all');
  const read = useReadBroker();
  const login = useBrokerLogin();
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState<string>();
  const [answer] = useState(readAnswer);
  const [problem, setProblem] = useState(answer && 'problem' in answer ? answer.problem : undefined);

  const { mutate: fetchShares } = read;
  useEffect(() => {
    if (!answer) return;
    // The code works only once, so it does not stay in the address or in the history of the browser.
    void navigate('/investments/brokers', { replace: true });
    const isNew = sessionStorage.getItem(PENDING) !== null;
    sessionStorage.removeItem(PENDING);
    if (isNew && 'pass' in answer) fetchShares(answer);
  }, [answer, navigate, fetchShares]);

  const busy = read.isPending || login.isPending;
  const update = ({ id, broker }: BrokerConnection) => {
    const { access } = BROKERS[broker];
    setProblem(undefined);
    login.reset();
    read.reset();
    if (access === 'approve') return fetchShares({ id });
    if (access === 'token') return setAsking(id);
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0'));
    const pending: Pending = { id, state: state.join('') };
    login.mutate(pending, {
      onSuccess: ({ url }) => {
        sessionStorage.setItem(PENDING, JSON.stringify(pending));
        window.location.assign(url);
      },
    });
  };
  const shown = read.data && brokers.data?.find(item => item.id === read.variables.id);
  const used = new Set(brokers.data?.map(item => item.accountId));
  const free = accounts.data?.filter(
    item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === 'stock') && !used.has(item.id)
  );

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('Brokers')}</h1>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plug size={16} />
          {t('Connect a broker')}
        </Button>
      </div>
      <Split
        side={
          <>
            <p className="max-w-prose text-muted">
              {t(
                'Read your shares and what you paid from your broker, instead of a file. This app only reads and never trades. Brokers end the access every night, so you allow each update yourself.'
              )}
            </p>
            <p className="max-w-prose text-muted">
              {rich(
                'Single trades are not part of it. For returns and tax, also {trades}. Mutual funds, also those at KFintech, come from {cas}.',
                {
                  trades: (
                    <Link to="/investments/trades" className={LINK}>
                      {t('import your trades')}
                    </Link>
                  ),
                  cas: (
                    <Link to="/investments/statement" className={LINK}>
                      {t('your CAS')}
                    </Link>
                  ),
                }
              )}
            </p>
          </>
        }
      >
        <Problem error={problem ?? brokers.error ?? accounts.error ?? read.error ?? login.error} />
        <Section title={t('Connected')}>
          {brokers.data?.length === 0 && (
            <Message icon={Plug} title={t('No broker yet')}>
              {t('Each broker goes into an investment account of its own.')}
            </Message>
          )}
          {brokers.data?.map(item => (
            <BrokerRow key={item.id} item={item} busy={busy} onUpdate={() => update(item)} />
          ))}
        </Section>
        {read.isPending && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
        {shown && <Review key={read.submittedAt} item={shown} reading={read.data} />}
      </Split>
      <Dialog title={t('Connect a broker')} open={adding} onOpenChange={setAdding}>
        {free && <ConnectForm accounts={free} onDone={() => setAdding(false)} />}
      </Dialog>
      <Dialog
        title={t('Access token from INDstocks')}
        open={asking !== undefined}
        onOpenChange={next => !next && setAsking(undefined)}
      >
        <TokenForm
          onSubmit={token => {
            const id = asking!;
            setAsking(undefined);
            fetchShares({ id, pass: token });
          }}
        />
      </Dialog>
    </div>
  );
}

function BrokerRow({ item, busy, onUpdate }: { item: BrokerConnection; busy: boolean; onUpdate: () => void }) {
  const remove = useDisconnectBroker();
  const { name, site, access } = BROKERS[item.broker];
  const ask = () => {
    if (window.confirm(t('Disconnect {name}? The saved key is deleted. Your shares stay.', { name })))
      remove.mutate(item.id);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold">{name}</p>
        <p className="text-small text-muted">
          {item.lastReadAt
            ? t('Into {account}, last read {time}', { account: item.account, time: formatTime(item.lastReadAt) })
            : t('Into {account}, not read yet', { account: item.account })}
        </p>
        {access === 'approve' && (
          <p className="text-small text-muted">
            {rich('Approve the key {link} first, once a day.', {
              link: (
                <a href={site} target="_blank" rel="noreferrer" className={LINK}>
                  {t('at Groww')}
                </a>
              ),
            })}
          </p>
        )}
        <Problem error={remove.error} />
      </div>
      <Button small disabled={remove.isPending} aria-label={t('Disconnect {name}', { name })} onClick={ask}>
        {t('Disconnect')}
      </Button>
      <Button small look="main" disabled={busy} aria-label={t('Update from {name}', { name })} onClick={onUpdate}>
        {t('Update')}
      </Button>
    </div>
  );
}

function ConnectForm({ accounts, onDone }: { accounts: Account[]; onDone: () => void }) {
  const connect = useConnectBroker();
  const [broker, setBroker] = useState<Broker>('zerodha');
  const { site, access, steps } = BROKERS[broker];
  if (accounts.length === 0) {
    return <NoAccount>{t('Each broker goes into an investment account of its own.')}</NoAccount>;
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const textOf = (name: string) => String(form.get(name) ?? '').trim();
    const keys = access === 'token' ? {} : { key: textOf('key'), secret: textOf('secret') };
    connect.mutate({ broker, accountId: textOf('account'), ...keys }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <SelectField label={t('Broker')} value={broker} onChange={event => setBroker(event.target.value as Broker)}>
        {Object.entries(BROKERS).map(([id, { name }]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </SelectField>
      <p>
        {steps}{' '}
        <a href={site} target="_blank" rel="noreferrer" className={LINK}>
          {new URL(site).host}
        </a>
      </p>
      {access === 'login' && (
        <CopyField
          label={t('Redirect URL')}
          value={`${window.location.origin}/investments/brokers`}
          hint={t('Enter it at the broker exactly like this. Always open this app at the same address.')}
        />
      )}
      {access !== 'token' && (
        <>
          <Field key={`${broker}-key`} label={t('API key')} name="key" required maxLength={500} autoComplete="off" />
          <Field
            key={`${broker}-secret`}
            label={t('API secret')}
            name="secret"
            type="password"
            required
            maxLength={500}
            autoComplete="off"
            hint={t('Saved encrypted on your server. It could also be used to trade, so give it to nobody.')}
          />
        </>
      )}
      <SelectField
        label={t('Into this investment account')}
        name="account"
        hint={t('Use one that has nothing else in it, or already has the shares of this broker.')}
      >
        {accounts.map(item => (
          <option key={item.id} value={item.id}>
            {item.name} ({spaceTitle(item.spaceName)})
          </option>
        ))}
      </SelectField>
      <Problem error={connect.error} />
      <FormButtons label={t('Connect')} busy={connect.isPending} />
    </form>
  );
}

function TokenForm({ onSubmit }: { onSubmit: (token: string) => void }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(String(new FormData(event.currentTarget).get('token')).trim());
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p>
        {rich('Create a token at {link} and paste it here. It is used once and not saved.', {
          link: (
            <a href={BROKERS.indmoney.site} target="_blank" rel="noreferrer" className={LINK}>
              {new URL(BROKERS.indmoney.site).host}
            </a>
          ),
        })}
      </p>
      <Field label={t('Access token')} name="token" type="password" required maxLength={5000} autoComplete="off" />
      <FormButtons label={t('Read shares')} busy={false} />
    </form>
  );
}

/** What an update would change. Nothing is saved before the person agrees. */
function Review({ item, reading }: { item: BrokerConnection; reading: BrokerReading }) {
  const { data, error, isFetching } = usePreviewBroker(item.id, reading);
  const run = useImportBroker(item.id);
  const undo = useUndoHoldings();
  const [done, setDone] = useState<{ id: string; count: number }>();
  const { name } = BROKERS[item.broker];
  const unpriced = new Set(reading.holdings.filter(one => one.price === null).map(one => one.isin));
  if (done) {
    return (
      <Section title={name}>
        <Imported
          id={done.id}
          text={
            done.count > 0
              ? t('{plural} added or changed.', { plural: plural(done.count, t('holding'), t('holdings')) })
              : t('Only prices were updated.')
          }
          busy={undo.isPending}
          error={undo.error}
          onUndo={() => undo.mutate(done.id, { onSuccess: () => setDone(undefined) })}
        />
      </Section>
    );
  }
  return (
    <Section title={t('{name} into {account}', { name, account: item.account })}>
      <p className="px-4 py-3 text-muted">
        {t('What you held at the end of {date}. Trades of today follow tomorrow.', {
          date: formatFullDay(reading.date),
        })}
      </p>
      {reading.leftOut.length > 0 && (
        <p role="alert" className="flex items-start gap-2 px-4 py-3">
          <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
          <span>{t('Not readable, so left as they are: {names}.', { names: reading.leftOut.join(', ') })}</span>
        </p>
      )}
      {data && (
        <CountedChanges
          items={data.items}
          text={one => (
            <>
              {t('{units} at your broker.', { units: unitsText(one.units) })} {STATUS[one.status](one)}
              {unpriced.has(one.isin) && (
                <span className="block">{t('No price came along. Enter it under Update prices.')}</span>
              )}
            </>
          )}
        />
      )}
      <div className="flex flex-col items-start gap-3 px-4 py-3">
        <Problem error={error ?? run.error} />
        <Button
          look="main"
          disabled={!data || isFetching || run.isPending}
          onClick={() => run.mutate(reading, { onSuccess: setDone })}
        >
          {t('Save')}
        </Button>
      </div>
    </Section>
  );
}
