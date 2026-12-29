import type { CreatedLink } from '@richebutler/contract';
import { formatTime } from '@/lib/date';
import { CopyField } from '@/ui/copy-field';
import { t } from '@/lib/i18n';

export function SharedLink({ link }: { link: CreatedLink | undefined }) {
  if (!link) return null;
  return (
    <CopyField
      label={t('Send this link privately')}
      value={link.url}
      hint={t('Works once, until {expiresAt}. Anyone who has it can use it.', {
        expiresAt: formatTime(link.expiresAt),
      })}
    />
  );
}
