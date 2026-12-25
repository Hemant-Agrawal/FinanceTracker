import type { FeatureKey } from '@financetracker/contract';
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  ChartPie,
  Goal,
  Landmark,
  Server,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUser } from '@/data/api';

export interface NavItem {
  /** Hidden while this feature is turned off. */
  feature?: FeatureKey;
  adminOnly?: boolean;
  to: string;
  label: string;
  icon: LucideIcon;
  /** Small hover movement that suits the object. */
  move: 'tip' | 'dip' | 'lift' | 'slide' | 'turn';
  /** Set for pages that are not built yet: what the page will do. */
  planned?: string;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    items: [
      { to: '/', label: 'Today', icon: Sun, move: 'turn' },
      {
        to: '/notifications',
        label: 'Notifications',
        icon: Bell,
        move: 'tip',
      },
    ],
  },
  {
    label: 'Money',
    items: [
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, move: 'slide' },
      {
        to: '/accounts',
        label: 'Accounts',
        icon: Landmark,
        move: 'dip',
      },
      {
        to: '/bills',
        label: 'Bills and SIPs',
        icon: CalendarClock,
        move: 'tip',
        feature: 'bills',
      },
    ],
  },
  {
    label: 'Growth',
    items: [
      {
        to: '/investments',
        label: 'Investments',
        icon: TrendingUp,
        move: 'lift',
        feature: 'investments',
        planned: 'Mutual funds from your CAS, stocks from CSV, and their returns.',
      },
      {
        to: '/goals',
        label: 'Goals',
        icon: Goal,
        move: 'lift',
        feature: 'goals',
        planned: 'Save towards something alone or together, with each person’s share shown.',
      },
      {
        to: '/reports',
        label: 'Reports',
        icon: ChartPie,
        move: 'turn',
        feature: 'reports',
        planned: 'Charts for spending, income and net worth.',
      },
    ],
  },
  {
    label: 'Manage',
    items: [
      { to: '/assistants', label: 'AI assistants', icon: Sparkles, move: 'lift', feature: 'ai' },
      {
        to: '/settings',
        label: 'Settings',
        icon: Settings,
        move: 'turn',
      },
      { to: '/admin', label: 'Server admin', icon: Server, move: 'dip', adminOnly: true },
    ],
  },
];

export const NAV_ITEMS = NAVIGATION.flatMap(group => group.items);

/** The menu for this person: without features that are off, and without groups that end up empty. */
export function useNavigation(): NavGroup[] {
  const { role, features } = useCurrentUser();
  return NAVIGATION.map(group => ({
    ...group,
    items: group.items.filter(
      item => (!item.feature || features[item.feature]) && (!item.adminOnly || role === 'admin')
    ),
  })).filter(group => group.items.length > 0);
}

/** The three items kept within thumb reach on phones. The rest sit under Menu. */
export function usePhoneItems(): NavItem[] {
  const items = useNavigation().flatMap(group => group.items);
  return ['/', '/transactions', '/bills', '/accounts']
    .flatMap(to => items.find(item => item.to === to) ?? [])
    .slice(0, 3);
}
