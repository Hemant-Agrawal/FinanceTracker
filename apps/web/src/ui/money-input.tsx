import { useRef, type ChangeEvent, type ComponentProps } from 'react';
import { groupMoney, groupSum } from '@/lib/money';

export type MoneyInputProps = Omit<ComponentProps<'input'>, 'value' | 'defaultValue'> & {
  value?: string;
  defaultValue?: string;
  /** Decides where the commas go. Rupees when left out. */
  currency?: string;
  /** Several numbers may be added up, such as 100+200. */
  sums?: boolean;
};

const isMark = (letter: string | undefined) => letter === ',';
const lengthOf = (text: string) => text.replace(/[,\s]/g, '').length;

/** The place in a text after this many letters, not counting commas. */
function placeAfter(text: string, count: number): number {
  let place = 0;
  for (let seen = 0; seen < count && place < text.length; place++) if (!isMark(text[place])) seen++;
  return place;
}

/** An amount that gets its commas while it is typed. The cursor stays where it was. */
export function MoneyInput({ value, defaultValue, currency, sums, onChange, onKeyDown, ...props }: MoneyInputProps) {
  const group = sums ? groupSum : groupMoney;
  const before = useRef<string>(undefined);
  const format = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    let text = input.value;
    let behind = lengthOf(text.slice(0, input.selectionStart ?? text.length));
    const { inputType = '' } = event.nativeEvent as InputEvent;
    // Only a comma was deleted. It would come right back, so the digit next to it goes instead.
    if (
      inputType.startsWith('deleteContent') &&
      before.current !== undefined &&
      before.current.length === text.length + 1 &&
      lengthOf(before.current) === lengthOf(text)
    ) {
      const plain = text.replaceAll(',', '');
      if (inputType === 'deleteContentForward') text = plain.slice(0, behind) + plain.slice(behind + 1);
      else if (behind > 0) text = plain.slice(0, --behind) + plain.slice(behind + 1);
    }
    const grouped = group(text, currency);
    if (grouped !== input.value) {
      input.value = grouped;
      const place = placeAfter(grouped, behind);
      input.setSelectionRange(place, place);
    }
    before.current = grouped;
    onChange?.(event);
  };
  return (
    <input
      inputMode="decimal"
      autoComplete="off"
      {...props}
      {...(value !== undefined && { value: group(value, currency) })}
      {...(defaultValue !== undefined && { defaultValue: group(defaultValue, currency) })}
      onKeyDown={event => {
        before.current = event.currentTarget.value;
        onKeyDown?.(event);
      }}
      onChange={format}
    />
  );
}
