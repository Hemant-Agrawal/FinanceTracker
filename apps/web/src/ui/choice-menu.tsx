import { Check, type LucideIcon } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Fragment, type ReactNode } from 'react';

interface ChoiceMenuProps<T extends string> {
  children: ReactNode;
  label: string;
  value: T;
  options: {
    value: T;
    label: string;
    hint?: ReactNode;
    icon?: LucideIcon;
    /** Starts a group of its own. */ heading?: string;
  }[];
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
          className="float-enter z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-52 overflow-y-auto rounded-card border border-line bg-surface p-1.5 shadow-float"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={next => onChange(next as T)}>
            {options.map(option => (
              <Fragment key={option.value}>
                {option.heading && (
                  <DropdownMenu.Label className="px-2.5 pt-2.5 pb-1 text-small font-semibold text-muted">
                    {option.heading}
                  </DropdownMenu.Label>
                )}
                <DropdownMenu.RadioItem
                  value={option.value}
                  className="group flex min-h-(--control-h) items-center gap-3 rounded-control px-2.5 py-1.5 outline-none data-highlighted:bg-hover data-[state=checked]:bg-accent-soft"
                >
                  {option.icon && (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-hover text-muted group-data-[state=checked]:bg-accent group-data-[state=checked]:text-on-accent">
                      <option.icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{option.label}</span>
                    {option.hint && <span className="block text-small text-muted">{option.hint}</span>}
                  </span>
                  <DropdownMenu.ItemIndicator>
                    <Check size={16} className="text-accent" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              </Fragment>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
