import type { FeatureKey } from '@richebutler/contract';
import {
  History,
  Info,
  Download,
  ScrollText,
  ArrowLeftRight,
  Bell,
  BookOpenText,
  CalendarClock,
  ChartPie,
  HardDrive,
  House,
  KeyRound,
  Landmark,
  Mail,
  MessageSquareText,
  Plug,
  Server,
  Settings,
  Smartphone,
  Sparkles,
  Tags,
  ToggleRight,
  TrendingUp,
  UserCog,
  UserRound,
  Users,
  Wallet,
  Wand2,
  Webhook,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUser } from '@/data/api';
import { t } from '@/lib/i18n';

/** Small hover movement that suits the object. */
type Move = 'tip' | 'dip' | 'lift' | 'slide' | 'turn';

interface NavPage {
  to: string;
  label: string;
  /** Hidden while this feature is turned off. */
  feature?: FeatureKey;
  adminOnly?: boolean;
  /** Pages that are opened from this one. The entry stays marked there, so people see where they are. */
  within?: string[];
  /** Pages below this address have entries of their own. */
  exact?: boolean;
}

/** A page with a picture, so it can stand alone in the menu. */
export interface NavItem extends NavPage {
  icon: LucideIcon;
  move: Move;
}

/** Pages about the same thing. Opens to show them. */
export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  move: Move;
  pages: NavPage[];
}

export interface SettingsGroup {
  id: string;
  label: string;
  /** Stands before the name on phones, where the group opens to show its pages. */
  icon: LucideIcon;
  move: Move;
  items: NavItem[];
}

const HOME: NavItem = { to: '/', label: t('Home|page'), icon: House, move: 'lift' };

// What happened, what is planned, what is owned, what it adds up to, and with whom.
export const GROUPS: NavGroup[] = [
  {
    id: 'money',
    label: t('Money'),
    icon: Wallet,
    move: 'tip',
    pages: [
      { to: '/transactions', label: t('Transactions'), within: ['/review', '/import'] },
      { to: '/accounts', label: t('Accounts'), within: ['/cards'] },
      { to: '/statements', label: t('Statements') },
      { to: '/splitting', label: t('Splitting'), feature: 'splitting' },
    ],
  },
  {
    id: 'plan',
    label: t('Plan'),
    icon: CalendarClock,
    move: 'dip',
    pages: [
      { to: '/budgets', label: t('Budgets'), feature: 'budgets' },
      { to: '/bills', label: t('Bills and SIPs'), feature: 'bills' },
      { to: '/calendar', label: t('Calendar'), feature: 'bills' },
      { to: '/goals', label: t('Goals'), feature: 'goals' },
    ],
  },
  {
    id: 'wealth',
    label: t('Wealth'),
    icon: TrendingUp,
    move: 'lift',
    pages: [
      { to: '/net-worth', label: t('Net worth') },
      { to: '/investments', label: t('Investments'), feature: 'investments' },
      { to: '/loans', label: t('Loans'), feature: 'investments' },
    ],
  },
  {
    id: 'insights',
    label: t('Insights'),
    icon: ChartPie,
    move: 'turn',
    pages: [
      { to: '/reports', label: t('Reports'), feature: 'reports' },
      { to: '/dashboards', label: t('Custom dashboards'), feature: 'reports' },
      { to: '/checks', label: t('Bank check'), feature: 'checks' },
    ],
  },
  {
    id: 'together',
    label: t('Family and friends'),
    icon: Users,
    move: 'lift',
    pages: [
      { to: '/people', label: t('People') },
      { to: '/handover', label: t('Family handover'), feature: 'handover' },
    ],
  },
];

/** Leads to a menu of its own, with the server at its end for admins. */
const SETTINGS_ENTRY: NavItem = { to: '/settings', label: t('Settings'), icon: Settings, move: 'turn' };

/** The settings have a menu of their own, which takes the place of the one above. */
export const SETTINGS: SettingsGroup[] = [
  {
    id: 'settings-you',
    label: t('You'),
    icon: UserRound,
    move: 'lift',
    items: [
      { to: '/settings/profile', label: t('Profile'), icon: UserRound, move: 'lift' },
      { to: '/settings', label: t('Login and security'), icon: KeyRound, move: 'tip', exact: true },
      { to: '/settings/notifications', label: t('Notifications'), icon: Bell, move: 'tip' },
      { to: '/settings/device', label: t('Device and data'), icon: Smartphone, move: 'dip' },
      { to: '/settings/app', label: t('Get the app'), icon: Download, move: 'dip' },
      { to: '/settings/history', label: t('History'), icon: History, move: 'turn' },
      { to: '/settings/about', label: t('About'), icon: Info, move: 'tip' },
    ],
  },
  {
    id: 'settings-sorting',
    label: t('Money'),
    icon: Wallet,
    move: 'tip',
    items: [
      { to: '/categories', label: t('Categories'), icon: Tags, move: 'tip' },
      { to: '/rules', label: t('Rules'), icon: Wand2, move: 'turn' },
      { to: '/messages', label: t('Bank messages'), icon: MessageSquareText, move: 'dip', feature: 'messages' },
      { to: '/gmail', label: t('Bank mail'), icon: Mail, move: 'dip', feature: 'gmail' },
    ],
  },
  {
    id: 'settings-connections',
    label: t('Connections'),
    icon: Plug,
    move: 'dip',
    items: [
      { to: '/assistants', label: t('AI assistants (MCP)'), icon: Sparkles, move: 'lift', feature: 'ai' },
      { to: '/keys', label: t('API keys'), icon: Webhook, move: 'turn', feature: 'api' },
    ],
  },
  {
    id: 'settings-server',
    label: t('Server'),
    icon: Server,
    move: 'dip',
    items: [
      { to: '/admin', label: t('User management'), icon: UserCog, move: 'lift', adminOnly: true, exact: true },
      { to: '/admin/features', label: t('Features'), icon: ToggleRight, move: 'slide', adminOnly: true },
      { to: '/admin/backups', label: t('Backups'), icon: HardDrive, move: 'dip', adminOnly: true },
      { to: '/admin/reading', label: t('Reading files'), icon: BookOpenText, move: 'tip', adminOnly: true },
      { to: '/admin/status', label: t('Email and status'), icon: Server, move: 'dip', adminOnly: true },
      { to: '/admin/audit', label: t('Audit log'), icon: ScrollText, move: 'tip', adminOnly: true },
    ],
  },
];

/** Also for pages below, such as one account. */
export const isWithin = ({ to, within = [], exact }: NavPage, pathname: string) =>
  [to, ...within].some(path => pathname === path || (!exact && path !== '/' && pathname.startsWith(`${path}/`)));

export const isInSettings = (pathname: string) =>
  SETTINGS.some(group => group.items.some(item => isWithin(item, pathname)));

function useIsShown() {
  const { role, features } = useCurrentUser();
  return ({ feature, adminOnly }: NavPage) => (!feature || features[feature]) && (!adminOnly || role === 'admin');
}

/** The menu for this person: without features that are off, and without groups that end up empty. */
export function useNavigation() {
  const isShown = useIsShown();
  return {
    home: HOME,
    groups: GROUPS.map(group => ({ ...group, pages: group.pages.filter(isShown) })).filter(
      group => group.pages.length > 0
    ),
    settings: SETTINGS_ENTRY,
  };
}

export function useSettingsNavigation(): SettingsGroup[] {
  const isShown = useIsShown();
  return SETTINGS.map(group => ({ ...group, items: group.items.filter(isShown) })).filter(
    group => group.items.length > 0
  );
}

/** Pages without an entry in a menu. They stand below the entry they belong to. */
export const BELOW: { at: string; to?: string; label: string }[] = [
  { at: '/notifications', label: t('Notifications') },
  { at: '/review', label: t('To check') },
  { at: '/import', label: t('Import a statement') },
  { at: '/import/wallet', label: t('Import from Wallet by BudgetBakers') },
  { at: '/cards', label: t('Cards') },
  { at: '/splitting/friends', to: '/splitting?show=friends', label: t('Friends') },
  { at: '/investments/statement', label: t('Import a CAS') },
  { at: '/investments/trades', label: t('Import trades') },
  { at: '/investments/demat', label: t('Import a demat CAS') },
  { at: '/investments/brokers', label: t('Brokers') },
];

/** One step of the path to a page. Groups of the menu have no page of their own. */
export interface Crumb {
  label: string;
  to?: string;
}

/** The path from the first page to this one. The name of something like one account comes from its own page. */
export function useTrail(pathname: string): Crumb[] {
  const { groups } = useNavigation();
  const settings = useSettingsNavigation();
  const path: Crumb[] = [{ label: HOME.label, to: HOME.to }];
  const group = groups.find(({ pages }) => pages.some(page => isWithin(page, pathname)));
  const page = group?.pages.find(item => isWithin(item, pathname));
  const part = settings.find(({ items }) => items.some(item => isWithin(item, pathname)));
  const item = part?.items.find(entry => isWithin(entry, pathname));
  if (group && page) path.push({ label: group.label }, { label: page.label, to: page.to });
  else if (part && item)
    path.push({ label: SETTINGS_ENTRY.label }, { label: part.label }, { label: item.label, to: item.to });
  const below = BELOW.filter(({ at }) => pathname === at || pathname.startsWith(`${at}/`));
  return [...path, ...below.map(({ at, to, label }) => ({ label, to: to ?? at }))];
}

/** Kept within thumb reach on phones. The rest sits under Menu. */
export const PHONE_ITEMS: NavItem[] = [
  HOME,
  {
    to: '/transactions',
    label: t('Transactions'),
    icon: ArrowLeftRight,
    move: 'slide',
    within: ['/review', '/import'],
  },
  { to: '/accounts', label: t('Accounts'), icon: Landmark, move: 'dip', within: ['/cards'] },
];

const LAST = 'last-page';

/** Remembers the page someone was on, so the way out of the settings leads back there. */
export function rememberPage(address: string): void {
  try {
    sessionStorage.setItem(LAST, address);
  } catch {
    // Storage can be blocked. The way back then leads home.
  }
}

export function lastPage(): string {
  try {
    return sessionStorage.getItem(LAST) ?? '/';
  } catch {
    return '/';
  }
}
