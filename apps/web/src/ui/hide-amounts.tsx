import { Eye, EyeOff } from 'lucide-react';
import { t } from '@/lib/i18n';
import { usePreferences } from '@/lib/preferences';
import { Button } from '@/ui/button';

/** Hides every amount in the app, for when someone looks over the shoulder. Stands beside the largest ones. */
export function HideAmounts() {
  const { amountsHidden, toggleAmounts } = usePreferences();
  const label = amountsHidden ? t('Show amounts') : t('Hide amounts');
  const Icon = amountsHidden ? EyeOff : Eye;
  return (
    <Button look="quiet" icon onClick={toggleAmounts} aria-label={label} title={label}>
      <Icon size={18} />
    </Button>
  );
}
