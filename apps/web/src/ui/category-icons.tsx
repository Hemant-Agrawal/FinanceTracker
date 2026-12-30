import {
  Baby,
  BedDouble,
  Bike,
  BookOpen,
  BriefcaseBusiness,
  Car,
  Coffee,
  Coins,
  Droplet,
  Dumbbell,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandHeart,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Lightbulb,
  Music,
  PartyPopper,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Scissors,
  Shapes,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sprout,
  Tag,
  Ticket,
  TramFront,
  Tv,
  Users,
  Utensils,
  Wifi,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { createContext, use, useMemo, type ReactNode } from 'react';
import { useCategoriesIn } from '@/data/api';
import { t } from '@/lib/i18n';

/** What people can choose for a category. The key is saved, so it never changes. */
export const ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  receipt: { icon: Receipt, label: t('Bill|icon') },
  utensils: { icon: Utensils, label: t('Food|icon') },
  coffee: { icon: Coffee, label: t('Coffee|icon') },
  basket: { icon: ShoppingBasket, label: t('Basket|icon') },
  bag: { icon: ShoppingBag, label: t('Shopping|icon') },
  shirt: { icon: Shirt, label: t('Clothes|icon') },
  house: { icon: House, label: t('House|icon') },
  sofa: { icon: Sofa, label: t('Furniture|icon') },
  wrench: { icon: Wrench, label: t('Repairs|icon') },
  bulb: { icon: Lightbulb, label: t('Electricity|icon') },
  droplet: { icon: Droplet, label: t('Water|icon') },
  flame: { icon: Flame, label: t('Gas|icon') },
  wifi: { icon: Wifi, label: t('Internet|icon') },
  phone: { icon: Smartphone, label: t('Phone|icon') },
  tv: { icon: Tv, label: t('TV|icon') },
  fuel: { icon: Fuel, label: t('Fuel|icon') },
  car: { icon: Car, label: t('Car|icon') },
  bike: { icon: Bike, label: t('Bike|icon') },
  train: { icon: TramFront, label: t('Train|icon') },
  plane: { icon: Plane, label: t('Flight|icon') },
  hotel: { icon: BedDouble, label: t('Hotel|icon') },
  heart: { icon: HeartPulse, label: t('Health|icon') },
  pill: { icon: Pill, label: t('Medicine|icon') },
  dumbbell: { icon: Dumbbell, label: t('Fitness|icon') },
  scissors: { icon: Scissors, label: t('Salon|icon') },
  baby: { icon: Baby, label: t('Children|icon') },
  school: { icon: GraduationCap, label: t('School|icon') },
  book: { icon: BookOpen, label: t('Books|icon') },
  paw: { icon: PawPrint, label: t('Pets|icon') },
  plant: { icon: Sprout, label: t('Garden|icon') },
  gift: { icon: Gift, label: t('Gifts|icon') },
  party: { icon: PartyPopper, label: t('Celebrations|icon') },
  ticket: { icon: Ticket, label: t('Tickets|icon') },
  music: { icon: Music, label: t('Music|icon') },
  game: { icon: Gamepad2, label: t('Games|icon') },
  donation: { icon: HandHeart, label: t('Donations|icon') },
  people: { icon: Users, label: t('People|icon') },
  shield: { icon: ShieldCheck, label: t('Insurance|icon') },
  bank: { icon: Landmark, label: t('Bank|icon') },
  piggy: { icon: PiggyBank, label: t('Savings|icon') },
  percent: { icon: Percent, label: t('Interest|icon') },
  coins: { icon: Coins, label: t('Money|icon') },
  work: { icon: BriefcaseBusiness, label: t('Work|icon') },
  laptop: { icon: Laptop, label: t('Computer|icon') },
  other: { icon: Shapes, label: t('Other|icon') },
  tag: { icon: Tag, label: t('Tag|icon') },
};

/** The pictures of the starting categories. */
export const STANDARD: Record<string, string> = {
  Bills: 'receipt',
  'Eating out': 'utensils',
  Fuel: 'fuel',
  Fun: 'ticket',
  Groceries: 'basket',
  Health: 'heart',
  Home: 'house',
  'Other spending': 'other',
  Shopping: 'bag',
  Travel: 'train',
  Interest: 'percent',
  'Other income': 'coins',
  Salary: 'work',
};

type Pictures = Map<string, string>;
const PicturesContext = createContext<Pictures>(new Map());
const placeOf = (spaceId: string, name: string) => `${spaceId} ${name}`;

/** Knows the picture of every category, so a list only has to name it. */
export function CategoryPictures({ children }: { children: ReactNode }) {
  const categories = useCategoriesIn('all');
  const pictures = useMemo(() => {
    const found: Pictures = new Map();
    for (const { spaceId, name, icon, standardName } of categories) {
      const picture = icon ?? (standardName ? STANDARD[standardName] : undefined);
      if (!picture) continue;
      found.set(placeOf(spaceId, name), picture);
      // The own space comes first. Its picture also stands for the same name elsewhere, such as in a group.
      if (!found.has(name)) found.set(name, picture);
    }
    return found;
  }, [categories]);
  return <PicturesContext value={pictures}>{children}</PicturesContext>;
}

export function usePicture(name: string, spaceId?: string): string | undefined {
  const pictures = use(PicturesContext);
  return (spaceId && pictures.get(placeOf(spaceId, name))) || pictures.get(name) || STANDARD[name];
}
