import { useLocation, useNavigate } from 'react-router';
import { isWithin, useNavigation } from '@/layout/navigation';
import { PillTabs } from '@/ui/pill-tabs';

/** The way between pages that share one entry of the menu. Left out when only one of them is turned on. */
export function PageTabs() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const item = useNavigation()
    .flatMap(group => group.items)
    .find(entry => isWithin(entry, pathname));
  if (!item || item.tabs.length < 2) return null;
  return (
    <PillTabs
      label={item.label}
      value={pathname}
      options={item.tabs.map(({ to, label }) => ({ value: to, label }))}
      onChange={to => void navigate(to)}
    />
  );
}
