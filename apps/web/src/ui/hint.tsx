import { Tooltip } from 'radix-ui';
import type { ReactElement, ReactNode } from 'react';

interface HintProps {
  text: ReactNode;
  /** What it is about. Has to say the same to screen readers by itself. */
  children: ReactElement;
}

/** A few words that show under the mouse, or when a button is reached by keyboard. */
export function Hint({ text, children }: HintProps) {
  return (
    <Tooltip.Provider delayDuration={150}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            collisionPadding={8}
            className="float-enter z-50 max-w-72 rounded-control bg-ink px-2.5 py-1.5 font-medium text-page"
          >
            {text}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
