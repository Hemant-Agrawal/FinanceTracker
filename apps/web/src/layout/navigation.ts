import type { FeatureKey } from '@richebutler/contract';
import {
  ArrowLeftRight,
  CalendarClock,
  ChartPie,
  CreditCard,
  Gauge,
  Goal,
  HandCoins,
  History,
  House,
  Landmark,
  LayoutDashboard,
  Scale,
  SearchCheck,
  Server,
  Settings,
  Sparkles,
  Split,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUser } from '@/data/api';
import { t } from '@/lib/i18n';

interface NavTab {
  to: string;
  label: string;
  /** Hidden while this feature is turned off. */
  feature?: FeatureKey;
}

interface NavEntry extends Omit<NavTab, 'to'> {
  icon: LucideIcon;
  /** Small hover movement that suits the object. */
  move: 'tip' | 'dip' | 'lift' | 'slide' | 'turn';
  adminOnly?: boolean;
  /** The page, or several that share this entry and show as tabs on each of them. */
  pages: [NavTab, ...NavTab[]] | string;
  /** Pages that are opened from this one. The entry stays marked there, so people see where they are. */
  within?: string[];
}

export interface NavItem extends Omit<NavEntry, 'pages' | 'within'> {
  to: string;
  tabs: NavTab[];
  /** Every address for which this entry is marked. */
  covers: string[];
}

export interface NavGroup<Item = NavItem> {
  label?: string;
  /** Stands at the bottom of the menu, for what is set up once and seldom opened. */
  atBottom?: boolean;
  items: Item[];
}

// Home comes first and settings come last, as in most money apps. In between: what happened, what is planned, what is
// owned, and what it adds up to.
const NAVIGATION: NavGroup<NavEntry>[] = [
  { items: [{ pages: '/', label: t('Home|page'), icon: House, move: 'lift' }] },
  {
    label: t('Money'),
    items: [
      {
        pages: '/transactions',
        label: t('Transactions'),
        icon: ArrowLeftRight,
        move: 'slide',
        within: ['/review', '/rules', '/categories', '/import'],
      },
      { pages: '/accounts', label: t('Accounts'), icon: Landmark, move: 'dip' },
      {
        pages: [
          { to: '/cards', label: t('Cards and details'), feature: 'vault' },
          { to: '/rewards', label: t('Card rewards'), feature: 'rewards' },
        ],
        label: t('Cards'),
        icon: CreditCard,
        move: 'tip',
      },
      { pages: '/splitting', label: t('Splitting'), icon: Split, move: 'turn', feature: 'splitting' },
    ],
  },
  {
    label: t('Plan'),
    items: [
      { pages: '/budgets', label: t('Budgets'), icon: Gauge, move: 'turn', feature: 'budgets' },
      {
        pages: [
          { to: '/bills', label: t('Bills and SIPs') },
          { to: '/calendar', label: t('Calendar') },
        ],
        label: t('Bills and SIPs'),
        icon: CalendarClock,
        move: 'tip',
        feature: 'bills',
      },
      { pages: '/goals', label: t('Goals'), icon: Goal, move: 'lift', feature: 'goals' },
    ],
  },
  {
    label: t('Wealth'),
    items: [
      { pages: '/net-worth', label: t('Net worth'), icon: Scale, move: 'tip' },
      { pages: '/investments', label: t('Investments'), icon: TrendingUp, move: 'lift', feature: 'investments' },
      { pages: '/loans', label: t('Loans'), icon: HandCoins, move: 'dip', feature: 'investments' },
    ],
  },
  {
    label: t('Insights'),
    items: [
      { pages: '/reports', label: t('Reports'), icon: ChartPie, move: 'turn', feature: 'reports' },
      { pages: '/dashboards', label: t('Dashboards'), icon: LayoutDashboard, move: 'dip', feature: 'reports' },
      { pages: '/checks', label: t('Bank check'), icon: SearchCheck, move: 'tip', feature: 'checks' },
      { pages: '/history', label: t('History'), icon: History, move: 'turn' },
    ],
  },
  {
    atBottom: true,
    items: [
      {
        pages: [
          { to: '/people', label: t('People') },
          { to: '/handover', label: t('Family handover'), feature: 'handover' },
        ],
        label: t('Family and friends'),
        icon: Users,
        move: 'lift',
      },
      { pages: '/assistants', label: t('AI assistants'), icon: Sparkles, move: 'lift', feature: 'ai' },
      { pages: '/admin', label: t('Server admin'), icon: Server, move: 'dip', adminOnly: true },
      { pages: '/settings', label: t('Settings'), icon: Settings, move: 'turn', within: ['/messages', '/keys'] },
    ],
  },
];

/** The menu for this person: without features that are off, and without groups that end up empty. */
export function useNavigation(): NavGroup[] {
  const { role, features } = useCurrentUser();
  const isOn = ({ feature }: { feature?: FeatureKey }) => !feature || features[feature];
  return NAVIGATION.map(group => ({
    ...group,
    items: group.items.flatMap(({ pages, within = [], ...item }): NavItem[] => {
      const tabs = typeof pages === 'string' ? [{ to: pages, label: item.label }] : pages.filter(isOn);
      if (!tabs[0] || !isOn(item) || (item.adminOnly && role !== 'admin')) return [];
      return [{ ...item, to: tabs[0].to, tabs, covers: [...tabs.map(tab => tab.to), ...within] }];
    }),
  })).filter(group => group.items.length > 0);
}

/** Also for pages below, such as one account. */
export const isWithin = ({ covers }: NavItem, pathname: string) =>
  covers.some(to => pathname === to || (to !== '/' && pathname.startsWith(`${to}/`)));

/** The three items kept within thumb reach on phones. The rest sit under Menu. */
export function usePhoneItems(): NavItem[] {
  const items = useNavigation().flatMap(group => group.items);
  return ['/', '/transactions', '/accounts'].flatMap(to => items.find(item => item.to === to) ?? []);
}
