import { AccountEntries } from '@/pages/account-entries';
import { Split } from '@/ui/page';
import { CardBill, CardGoals } from '@/pages/card-terms';
import { RewardsSection } from '@/pages/rewards';
import { ArrowLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAccounts, useAssets, useCardOverview, useCurrentUser, useRewards, useVault } from '@/data/api';
import { lookOf } from '@/lib/account-look';
import { slugOf } from '@/lib/slug';
import { useNamed } from '@/lib/use-named';
import { spaceTitle } from '@/lib/wording';
import { isLoan } from '@/pages/asset-parts';
import { ForeignWorth } from '@/pages/foreign-parts';
import { CashSection, EndingsSection, ReconcileSection } from '@/pages/reconcile';
import { CardFace, VaultDialog, VaultForm } from '@/pages/vault-parts';
import { RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { BankDetails } from '@/pages/bank-details';
import { AccountStatements } from '@/pages/kept-files';
import { HistoryButton } from '@/pages/history-button';
import { t } from '@/lib/i18n';

/** Everything about one account in one place: what is in it, how to reach it, its cards and what happened. */
export function AccountPage() {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const id = useNamed(accounts.data) ?? '';
  const account = accounts.data?.find(item => item.id === id);
  const assets = useAssets('all');
  const asset = assets.data?.find(item => item.accountId === id);
  const vault = useVault();
  const hasRewards = features.rewards && account?.kind === 'card' && !account.foreign;
  const overview = useCardOverview(id, hasRewards);
  const rewards = useRewards('all').data?.find(item => hasRewards && item.accountId === id);
  const [addsCard, setAddsCard] = useState(false);
  const [opened, setOpened] = useState<string>();

  const back = (
    <Link to="/accounts" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
      <ArrowLeft size={14} aria-hidden="true" />
      {t('Accounts')}
    </Link>
  );
  if (!account) {
    return (
      <div className="page-wide flex flex-col gap-4">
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
  // A loan or deposit has one page, wherever someone comes from.
  const mayHavePage = features.investments && (account.kind === 'loan' || account.kind === 'investment');
  if (mayHavePage && assets.isPending) {
    return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  }
  if (mayHavePage && asset) return <Navigate replace to={`${isLoan(asset.kind) ? '/loans' : '/investments'}/${id}`} />;
  const look = lookOf(account);
  const mine = vault.data?.filter(item => item.isMine && item.accountId === id) ?? [];
  const cards = mine.filter(item => item.kind === 'card');
  const isCard = account.kind === 'card' && !account.foreign;
  const canHaveCards = features.vault && (account.kind === 'bank' || account.kind === 'card');

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      {back}
      <Split
        side={
          <>
            <section aria-label={account.name} className="rounded-card border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <IconTile icon={look.icon} tint={look.tint} />
                <div className="min-w-0 flex-1">
                  <h1 className="truncate text-title font-bold">{account.name}</h1>
                  <p className="text-small text-muted">
                    {look.label}
                    {account.holder && `, ${account.holder}`}, {spaceTitle(account.spaceName)}
                  </p>
                </div>
                <HistoryButton id={account.id} name={account.name} />
              </div>
              <RollingAmount
                value={account.balance}
                foreign={account.foreign}
                className="mt-4 block text-hero font-semibold"
              />
              {account.foreign && <ForeignWorth account={account} />}
              {isCard && <CardBill account={account} overview={overview.data} />}
            </section>
            {rewards && overview.data && (
              <RewardsSection card={rewards} statementDay={overview.data.terms.statementDay} />
            )}
            <Problem error={vault.error ?? assets.error ?? overview.error} />
            <BankDetails account={account} />
            {canHaveCards && vault.data && (
              <Section
                title={account.kind === 'card' ? t('The card') : t('Cards on this account')}
                action={
                  <Button small onClick={() => setAddsCard(true)}>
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
            <AccountStatements accountId={account.id} />
            {(account.kind === 'bank' || account.kind === 'card') && <EndingsSection account={account} />}
          </>
        }
      >
        {account.kind === 'cash' && account.canEdit && !account.foreign && <CashSection account={account} />}
        {isCard && overview.data && <CardGoals account={account} overview={overview.data} />}
        <AccountEntries account={account} slug={slugOf(account, accounts.data!)} />
        {['bank', 'card', 'other'].includes(account.kind) && !account.holds && <ReconcileSection account={account} />}
      </Split>
      <VaultDialog item={mine.find(item => item.id === opened)} onClose={() => setOpened(undefined)} />
      <Dialog title={t('Add card')} open={addsCard} onOpenChange={setAddsCard}>
        <VaultForm kind="card" accountId={id} onDone={() => setAddsCard(false)} />
      </Dialog>
    </div>
  );
}
