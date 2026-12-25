import { Check } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';

interface ChoiceMenuProps<T extends string> {
  children: ReactNode;
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  align?: 'start' | 'end';
}

/** Button that opens a list where one option is chosen. `children` is the button. */
export function ChoiceMenu<T extends string>({
  children,
  label,
  value,
  options,
  onChange,
  align = 'start',
}: ChoiceMenuProps<T>) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          aria-label={label}
          align={align}
          sideOffset={6}
          className="float-enter z-50 min-w-52 rounded-card border border-line bg-surface p-1.5 shadow-float"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={next => onChange(next as T)}>
            {options.map(option => (
              <DropdownMenu.RadioItem
                key={option.value}
                value={option.value}
                className="flex min-h-(--control-h) items-center justify-between gap-4 rounded-control px-2.5 py-1.5 outline-none data-highlighted:bg-hover"
              >
                <span>
                  <span className="block font-medium">{option.label}</span>
                  {option.hint && <span className="block text-small text-muted">{option.hint}</span>}
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check size={16} className="text-accent" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
