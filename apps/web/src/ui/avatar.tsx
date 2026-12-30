import { usePersonPicture } from '@/ui/person-pictures';

const SIZES = {
  small: 'size-6 text-[10px]',
  normal: 'size-9 text-small',
  large: 'size-14 text-section',
  huge: 'size-20 text-title',
};

/** The same name always gets the same colour, 0 to 5. */
export function tintNumber(text: string): number {
  let sum = 0;
  for (const character of text.trim().toLowerCase()) sum = (sum * 31 + character.codePointAt(0)!) % 997;
  return sum % 6;
}

export const tintOf = (text: string): string => `tint-${tintNumber(text)}`;

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0]!, words.at(-1)!] : [words[0]!];
  return letters
    .map(word => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

/** Always shown next to the name, so screen readers can skip it. */
export function Avatar({ name, size = 'normal' }: { name: string; size?: keyof typeof SIZES }) {
  const picture = usePersonPicture(name);
  if (picture) {
    return <img src={picture} alt="" className={`inline-block shrink-0 rounded-full object-cover ${SIZES[size]}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[size]} ${tintOf(name)}`}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, shown = 4 }: { names: string[]; shown?: number }) {
  return (
    <span className="flex shrink-0 -space-x-1" aria-hidden="true">
      {names.slice(0, shown).map((name, index) => (
        <span key={`${name}${index}`} className="rounded-full ring-2 ring-surface">
          <Avatar name={name} size="small" />
        </span>
      ))}
      {names.length > shown && (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-hover text-[10px] font-semibold text-muted ring-2 ring-surface">
          +{names.length - shown}
        </span>
      )}
    </span>
  );
}
