import { ToggleGroup } from 'radix-ui';
import { useLayoutEffect, useRef, useState } from 'react';

interface PillTabsProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Quiet for a second choice on a page, so that only the first one is filled with colour. */
  look?: 'main' | 'quiet';
}

/** The one tab style in the app. The filled shape glides to the chosen pill. */
export function PillTabs<T extends string>({ label, value, options, onChange, look = 'main' }: PillTabsProps<T>) {
  const list = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<{ left: number; width: number }>();

  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const measure = () => {
      const chosen = root.querySelector<HTMLElement>('[data-state="on"]');
      if (chosen) setShape({ left: chosen.offsetLeft, width: chosen.offsetWidth });
    };
    // Also fires on first layout and when the font loads.
    const observer = new ResizeObserver(measure);
    root.querySelectorAll('button').forEach(button => observer.observe(button));
    measure();
    return () => observer.disconnect();
  }, [value]);

  return (
    <div className="no-scrollbar max-w-full shrink-0 overflow-x-auto rounded-full">
      <ToggleGroup.Root
        ref={list}
        type="single"
        aria-label={label}
        value={value}
        onValueChange={next => next && onChange(next as T)}
        className="relative inline-flex gap-1 rounded-full bg-hover p-[3px]"
      >
        {shape && (
          <span
            aria-hidden="true"
            className={`glide absolute top-[3px] bottom-[3px] left-0 rounded-full ${look === 'main' ? 'bg-accent' : 'bg-surface shadow-[inset_0_0_0_1px_var(--field-line)]'}`}
            style={{ width: shape.width, transform: `translateX(${shape.left}px)` }}
          />
        )}
        {options.map(option => (
          <ToggleGroup.Item
            key={option.value}
            value={option.value}
            className={`relative h-(--control-h-small) rounded-full px-3.5 font-semibold whitespace-nowrap text-muted transition-colors hover:text-ink focus-visible:-outline-offset-2 ${look === 'main' ? 'data-[state=on]:text-on-accent' : 'data-[state=on]:text-ink'}`}
          >
            {option.label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
