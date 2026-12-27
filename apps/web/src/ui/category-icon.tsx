import {
  ArrowLeftRight,
  BriefcaseBusiness,
  Coins,
  Fuel,
  HeartPulse,
  House,
  Percent,
  Receipt,
  Shapes,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  Ticket,
  TramFront,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { tintNumber } from '@/ui/avatar';

const LOOKS: Record<string, [LucideIcon, number]> = {
  Bills: [Receipt, 0],
  'Eating out': [Utensils, 2],
  Fuel: [Fuel, 4],
  Fun: [Ticket, 3],
  Groceries: [ShoppingBasket, 1],
  Health: [HeartPulse, 4],
  Home: [House, 5],
  'Other spending': [Shapes, 0],
  Shopping: [ShoppingBag, 3],
  Travel: [TramFront, 5],
  Interest: [Percent, 1],
  'Other income': [Coins, 1],
  Salary: [BriefcaseBusiness, 1],
  'Opening balance': [ArrowLeftRight, 5],
};

/** A small picture for a category. People's own ones share a tag, each with its own colour. No name is money that moved. */
export function CategoryIcon({ name, small }: { name: string; small?: boolean }) {
  const [Icon, tint] = LOOKS[name] ?? (name ? [Tag, tintNumber(name)] : [ArrowLeftRight, 5]);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-control tint-${tint} ${small ? 'size-7' : 'size-9'}`}
    >
      <Icon size={small ? 15 : 18} strokeWidth={1.75} />
    </span>
  );
}
