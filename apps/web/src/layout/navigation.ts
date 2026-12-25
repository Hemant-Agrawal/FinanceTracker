import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  ChartPie,
  Goal,
  Landmark,
  Settings,
  Sun,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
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
        planned: 'Dues, approvals, invites, and failed imports or backups will collect here.',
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
        planned: 'Everything that repeats, with reminders before it is due.',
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
        planned: 'Mutual funds from your CAS, stocks from CSV, and their returns.',
      },
      {
        to: '/goals',
        label: 'Goals',
        icon: Goal,
        move: 'lift',
        planned: 'Save towards something alone or together, with each person’s share shown.',
      },
      {
        to: '/reports',
        label: 'Reports',
        icon: ChartPie,
        move: 'turn',
        planned: 'Charts for spending, income and net worth.',
      },
    ],
  },
  {
    label: 'Manage',
    items: [
      {
        to: '/settings',
        label: 'Settings',
        icon: Settings,
        move: 'turn',
      },
    ],
  },
];

export const NAV_ITEMS = NAVIGATION.flatMap(group => group.items);

/** The items kept within thumb reach on phones. The rest sit under Menu. */
export const PHONE_ITEMS = NAV_ITEMS.filter(item => ['/', '/transactions', '/bills'].includes(item.to));
