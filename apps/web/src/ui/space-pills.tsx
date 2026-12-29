import { useCurrentUser } from '@/data/api';
import { useChooseSpace, useChosenSpace } from '@/data/space';
import { t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { PillTabs } from '@/ui/pill-tabs';

/** Everything, or only one space. Someone with a single space has nothing to choose. */
export function SpacePills() {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const choose = useChooseSpace();
  if (spaces.length < 2) return null;
  return (
    <PillTabs
      look="quiet"
      label={t('Space')}
      value={chosen}
      options={[
        { value: 'all', label: t('All money') },
        ...spaces.map(item => ({ value: item.id, label: spaceTitle(item.name) })),
      ]}
      onChange={choose}
    />
  );
}
