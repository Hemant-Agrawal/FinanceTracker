import type { VaultItem } from '@richebutler/contract';
import { ArrowLeft, LockKeyhole, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAccounts, useAssets, useCurrentUser, useTransactions, useVault } from '@/data/api';
import { lookOf } from '@/lib/account-look';
import { formatDay } from '@/lib/date';
import { accountOf, categoryOf, fixedName, spaceTitle } from '@/lib/wording';
import { AssetDetail, isLoan, LoanPace } from '@/pages/asset-parts';
import { ForeignWorth } from '@/pages/foreign-parts';
import { EndingsSection, ReconcileSection } from '@/pages/reconcile';
import { CardFace, Reveal, VaultDialog, VaultForm } from '@/pages/vault-parts';
import { Amount, Gain, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { t } from '@/lib/i18n';

const SHOWN = 10;

/** Everything about one account in one place: what is in it, how to reach it, its cards and what happened. */
export function AccountPage() {
  const { id = '' } = useParams();
  const { features } = useCurrentUser();
  const navigate = useNavigate();
  const accounts = useAccounts('all');
  const account = accounts.data?.find(item => item.id === id);
  const assets = useAssets('all');
  const asset = assets.data?.find(item => item.accountId === id);
  const vault = useVault();
  const [form, setForm] = useState<VaultItem['kind']>();
  const [opened, setOpened] = useState<string>();

  const back = (
    <Link to="/accounts" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
      <ArrowLeft size={14} aria-hidden="true" />
      {t('Accounts')}
    </Link>
  );
  if (!account) {
    return (
      <div className="flex max-w-4xl flex-col gap-3">
        {back}
        <Problem
          error={accounts.error ?? (accounts.data ? t('This account does not exist, or is not yours to see.') : null)}
        />
        {accounts.isPending && (
          <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />
        )}
      </div>
    );
  }
  const look = lookOf(account);
  const mine = vault.data?.filter(item => item.isMine && item.accountId === id) ?? [];
  const details = mine.find(item => item.kind === 'account');
  const cards = mine.filter(item => item.kind === 'card');
  const canHaveDetails = features.vault && account.holds !== 'split' && account.kind !== 'cash';
  const canHaveCards = features.vault && (account.kind === 'bank' || account.kind === 'card');

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      {back}
      <section aria-label={account.name} className="rounded-card border border-line bg-surface p-5">
        <div className="flex items-center gap-3">
          <IconTile icon={look.icon} tint={look.tint} />
          <div className="min-w-0">
            <h1 className="truncate text-title font-bold">{account.name}</h1>
            <p className="text-small text-muted">
              {look.label}
              {account.holder && `, ${account.holder}`}, {spaceTitle(account.spaceName)}
            </p>
          </div>
        </div>
        <RollingAmount
          value={account.balance}
          foreign={account.foreign}
          className="mt-4 block text-hero font-semibold"
        />
        {account.foreign && <ForeignWorth account={account} />}
        {asset && !isLoan(asset.kind) && asset.gain !== null && (
          <p className="mt-2">
            <Gain gain={asset.gain} invested={asset.invested} />
          </p>
        )}
        {asset && isLoan(asset.kind) && <LoanPace item={asset} />}
      </section>
      <Problem error={vault.error ?? assets.error} />
      {asset && (
        <Section title={isLoan(asset.kind) ? t('What you owed over time') : t('Value over time')}>
          <div className="p-4">
            <AssetDetail item={asset} onGone={() => void navigate('/accounts')} />
          </div>
        </Section>
      )}
      {canHaveDetails && vault.data && (
        <Section
          title={t('Bank details')}
          action={
            details && (
              <Button small onClick={() => setOpened(details.id)}>
                {t('Manage')}
              </Button>
            )
          }
        >
          <div className="p-4">
            {details ? (
              <Reveal key={details.id} item={details} />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <LockKeyhole size={18} aria-hidden="true" className="shrink-0 text-muted" />
                <p className="min-w-0 flex-1 basis-60 text-muted">
                  {t('Keep the account number, IFSC, branch and customer ID here. Encrypted, and only you see them.')}
                </p>
                <Button onClick={() => setForm('account')}>{t('Add details')}</Button>
              </div>
            )}
          </div>
        </Section>
      )}
      {canHaveCards && vault.data && (
        <Section
          title={account.kind === 'card' ? t('The card') : t('Cards on this account')}
          action={
            <Button small onClick={() => setForm('card')}>
              <Plus size={14} />
              {t('Add card')}
            </Button>
          }
        >
          {cards.length === 0 ? (
            <p className="px-4 py-3 text-muted">{t('No card saved yet.')}</p>
          ) : (
            <ul className="grid gap-3 p-4 sm:grid-cols-2">
              {cards.map(item => (
                <li key={item.id}>
                  <CardFace item={item} onOpen={() => setOpened(item.id)} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
      {['bank', 'cash', 'card', 'other'].includes(account.kind) && !account.holds && (
        <ReconcileSection account={account} />
      )}
      {(account.kind === 'bank' || account.kind === 'card') && <EndingsSection account={account} />}
      <Recent accountId={id} name={account.name} />
      <VaultDialog item={mine.find(item => item.id === opened)} onClose={() => setOpened(undefined)} />
      <Dialog
        title={form === 'card' ? t('Add card') : t('Bank details of {name}', { name: account.name })}
        open={form !== undefined}
        onOpenChange={next => !next && setForm(undefined)}
      >
        {form && (
          <VaultForm
            kind={form}
            accountId={id}
            label={form === 'account' ? account.name : undefined}
            onDone={() => setForm(undefined)}
          />
        )}
      </Dialog>
    </div>
  );
}

/** Searched by name, so only rows that really touch this account are kept. */
function Recent({ accountId, name }: { accountId: string; name: string }) {
  const { data, error } = useTransactions({
    space: 'all',
    search: name,
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 50,
  });
  const rows = data?.rows.filter(row => row.accountId === accountId || row.targetId === accountId).slice(0, SHOWN);
  return (
    <Section
      title={t('Latest transactions')}
      action={
        <Link to={`/transactions?q=${encodeURIComponent(name)}`} className="px-2 font-semibold text-accent">
          {t('See all')}
        </Link>
      }
    >
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {rows?.length === 0 && <p className="px-4 py-3 text-muted">{t('Nothing yet.')}</p>}
      {rows?.map(row => (
        <div key={row.id} className="flex items-center gap-3 px-4 py-2">
          <CategoryIcon name={row.type === 'transfer' ? '' : row.category} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{fixedName(row.description)}</span>
            <span className="block truncate text-small text-muted">
              {row.type === 'transfer' ? `${accountOf(row)}, ${categoryOf(row)}` : categoryOf(row)}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <Amount
              value={row.amount}
              // Moved money is shown as this account has it.
              foreign={row.type === 'transfer' && row.targetId === accountId ? row.received : row.foreign}
              format={row.type === 'transfer' ? 'plain' : 'signed'}
              className="block font-semibold"
            />
            <span className="block text-small text-muted">{formatDay(row.date)}</span>
          </span>
        </div>
      ))}
    </Section>
  );
}
