import type { CreatedLink } from '@richebutler/contract';
import { formatTime } from '@/lib/date';
import { CopyField } from '@/ui/copy-field';
import { Problem } from '@/ui/field';
import { t } from '@/lib/i18n';

export function SharedLink({ link }: { link: CreatedLink | undefined }) {
  if (!link) return null;
  return (
    <div className="flex w-full flex-col gap-3">
      {link.emailed === true && <p role="status">{t('Sent by email. The same link is here too.')}</p>}
      {link.emailed === false && (
        <Problem error={t('The email could not be sent. Copy the link and send it yourself.')} />
      )}
      <CopyField
        label={t('Send this link privately')}
        value={link.url}
        hint={t('Works once, until {expiresAt}. Anyone who has it can use it.', {
          expiresAt: formatTime(link.expiresAt),
        })}
      />
    </div>
  );
}
