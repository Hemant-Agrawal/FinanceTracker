import type { VaultItem } from '@richebutler/contract';
import { ArrowLeft, ContactRound, Landmark, LockKeyhole, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAccounts, useCurrentUser, useRewards, useVault } from '@/data/api';
import { NotFoundPage } from '@/pages/not-found';
import { CardPicker } from '@/pages/rewards';
import { CardFace, VaultDialog, VaultForm } from '@/pages/vault-parts';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';
import { t } from '@/lib/i18n';

/** All cards at once: which one to use now, and their saved details. Everything else is on the page of each card. */
export function CardsPage() {
  const { features } = useCurrentUser();
  const [adding, setAdding] = useState(false);
  if (!features.vault && !features.rewards) return <NotFoundPage />;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <Link to="/accounts" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
        <ArrowLeft size={14} aria-hidden="true" />
        {t('Accounts')}
      </Link>
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('Cards')}</h1>
        {features.vault && (
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} />
            {t('Save a card')}
          </Button>
        )}
      </div>
      <Compared>{features.vault && <Details />}</Compared>
      <Dialog title={t('Add card')} open={adding} onOpenChange={setAdding}>
        <VaultForm kind="card" accountId={null} onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

/** With rates for a card, the comparison stands next to the cards. What one card gives is on its own page. */
function Compared({ children }: { children: ReactNode }) {
  const { features } = useCurrentUser();
  const { data } = useRewards('all');
  const withRates = (features.rewards && data?.filter(card => card.plan)) || [];
  if (withRates.length === 0) return children;
  return <Split side={<CardPicker cards={withRates} />}>{children}</Split>;
}

/** Saved cards and bank details, own ones and those others share. */
function Details() {
  const { data, error } = useVault();
  const accounts = useAccounts('all');
  const [openedId, setOpenedId] = useState<string>();

  const nameOf = (id: string | null) => accounts.data?.find(item => item.id === id)?.name;
  const mine = data?.filter(item => item.isMine) ?? [];
  const shared = data?.filter(item => !item.isMine) ?? [];
  const cards = (items: VaultItem[]) => items.filter(item => item.kind === 'card');
  const details = (items: VaultItem[]) => items.filter(item => item.kind === 'account');
  const faces = (items: VaultItem[]) => (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
      {items.map(item => (
        <li key={item.id}>
          <CardFace item={item} linkedTo={nameOf(item.accountId)} onOpen={() => setOpenedId(item.id)} />
        </li>
      ))}
    </ul>
  );
  const rows = (items: VaultItem[]) =>
    items.map(item => (
      <button
        key={item.id}
        onClick={() => setOpenedId(item.id)}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover"
      >
        <IconTile icon={Landmark} tint={0} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{item.label}</span>
          <span className="block truncate text-small text-muted">
            {item.isMine ? (item.ifsc ?? t('Bank details')) : t('From {ownerName}', { ownerName: item.ownerName })}
          </span>
        </span>
        {item.ending && <span className="shrink-0 text-muted">•••• {item.ending}</span>}
      </button>
    ));

  return (
    <>
      <div>
        <h2 className="text-section font-semibold">{t('Saved cards')}</h2>
        <p className="flex items-center gap-1.5 text-muted">
          <LockKeyhole size={14} aria-hidden="true" />
          {t('Stored encrypted, and shown only when you ask.')}
        </p>
      </div>
      <Problem error={error ?? accounts.error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data && mine.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={ContactRound} title={t('Never search for a card number again')}>
            {t(
              'Save your cards here, and bank details such as IFSC under each account. Share one with family when they need it, and see every time someone looks.'
            )}
          </Message>
        </div>
      )}
      {cards(mine).length > 0 && faces(cards(mine))}
      {details(mine).length > 0 && (
        <Section title={t('Bank details')} columns>
          {rows(details(mine))}
        </Section>
      )}
      {shared.length > 0 && (
        <section aria-label={t('Shared with you')} className="flex flex-col gap-3">
          <h2 className="text-section font-semibold">{t('Shared with you')}</h2>
          {cards(shared).length > 0 && faces(cards(shared))}
          {details(shared).length > 0 && (
            <div className="divide-y divide-line rounded-card border border-line bg-surface">
              {rows(details(shared))}
            </div>
          )}
        </section>
      )}
      <VaultDialog item={data?.find(item => item.id === openedId)} onClose={() => setOpenedId(undefined)} />
    </>
  );
}
