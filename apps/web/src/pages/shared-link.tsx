import type { CreatedLink } from '@financetracker/contract';
import { formatTime } from '@/lib/date';
import { CopyField } from '@/ui/copy-field';

export function SharedLink({ link }: { link: CreatedLink | undefined }) {
  if (!link) return null;
  return (
    <CopyField
      label="Send this link privately"
      value={link.url}
      hint={`Works once, until ${formatTime(link.expiresAt)}. Anyone who has it can use it.`}
    />
  );
}
