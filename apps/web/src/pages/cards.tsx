import type { VaultItem } from '@richebutler/contract';
import { ContactRound, Landmark, LockKeyhole, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAccounts, useCurrentUser, useVault } from '@/data/api';
import { NotFoundPage } from '@/pages/not-found';
import { CardFace, VaultDialog, VaultForm } from '@/pages/vault-parts';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { t } from '@/lib/i18n';
import { PageTabs } from '@/layout/page-tabs';

export function CardsPage() {
  const { features } = useCurrentUser();
  const { data, error } = useVault();
  const accounts = useAccounts('all');
  const [adding, setAdding] = useState(false);
  const [openedId, setOpenedId] = useState<string>();
  if (!features.vault) return <NotFoundPage />;

  const nameOf = (id: string | null) => accounts.data?.find(item => item.id === id)?.name;
  const mine = data?.filter(item => item.isMine) ?? [];
  const shared = data?.filter(item => !item.isMine) ?? [];
  const cards = (items: VaultItem[]) => items.filter(item => item.kind === 'card');
  const details = (items: VaultItem[]) => items.filter(item => item.kind === 'account');
  const faces = (items: VaultItem[]) => (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <PageTabs />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title font-bold">{t('Cards and bank details')}</h1>
          <p className="flex items-center gap-1.5 text-muted">
            <LockKeyhole size={14} aria-hidden="true" />
            {t('Stored encrypted, and shown only when you ask.')}
          </p>
        </div>
        <Button look="main" onClick={() => setAdding(true)}>
          <Plus size={16} />
          {t('Add card')}
        </Button>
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
      {details(mine).length > 0 && <Section title={t('Bank details')}>{rows(details(mine))}</Section>}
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
      <Dialog title={t('Add card')} open={adding} onOpenChange={setAdding}>
        <VaultForm kind="card" accountId={null} onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}
