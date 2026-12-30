import type { Account } from '@richebutler/contract';
import { LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { useCurrentUser, useVault } from '@/data/api';
import { t } from '@/lib/i18n';
import { Reveal, VaultDialog, VaultForm } from '@/pages/vault-parts';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Section } from '@/ui/section';

/** The numbers someone needs for a transfer or a call to the bank. Only the person who saved them sees them. */
export function BankDetails({ account }: { account: Account }) {
  const { features } = useCurrentUser();
  const vault = useVault();
  const [isAdding, setAdding] = useState(false);
  const [opened, setOpened] = useState<string>();
  if (!features.vault || account.holds === 'split' || account.kind === 'cash' || !vault.data) return null;
  const details = vault.data.find(item => item.isMine && item.accountId === account.id && item.kind === 'account');
  return (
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
            <Button onClick={() => setAdding(true)}>{t('Add details')}</Button>
          </div>
        )}
      </div>
      <VaultDialog item={details?.id === opened ? details : undefined} onClose={() => setOpened(undefined)} />
      <Dialog title={t('Bank details of {name}', { name: account.name })} open={isAdding} onOpenChange={setAdding}>
        <VaultForm kind="account" accountId={account.id} label={account.name} onDone={() => setAdding(false)} />
      </Dialog>
    </Section>
  );
}
