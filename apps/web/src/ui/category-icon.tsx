import { ArrowLeftRight, IndianRupee, Tag } from 'lucide-react';
import { tintNumber } from '@/ui/avatar';
import { ICONS, usePicture } from '@/ui/category-icons';

const TINTS: Record<string, number> = {
  Bills: 0,
  'Eating out': 2,
  Fuel: 4,
  Fun: 3,
  Groceries: 1,
  Health: 4,
  Home: 5,
  'Other spending': 0,
  Shopping: 3,
  Travel: 5,
  Interest: 1,
  'Other income': 1,
  Salary: 1,
  'Opening balance': 2,
};

interface CategoryIconProps {
  name: string;
  /** Spaces can have different pictures for the same name. */
  spaceId?: string;
  /** Shown instead of the saved one, while someone chooses. */
  icon?: string | null;
  small?: boolean;
}

/** A small picture for a category, each with its own colour. No name is money that moved. */
export function CategoryIcon({ name, spaceId, icon, small }: CategoryIconProps) {
  const saved = usePicture(name, spaceId);
  const Icon = !name
    ? ArrowLeftRight
    : name === 'Opening balance'
      ? IndianRupee
      : (ICONS[icon ?? saved ?? '']?.icon ?? Tag);
  const tint = TINTS[name] ?? (name ? tintNumber(name) : 5);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-control tint-${tint} ${small ? 'size-7' : 'size-9'}`}
    >
      <Icon size={small ? 15 : 18} strokeWidth={1.75} />
    </span>
  );
}
