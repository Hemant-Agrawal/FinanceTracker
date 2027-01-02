import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CALM } from '@/lib/media';

interface StepsProps {
  /** Which one is shown. A new name slides the next one in. */
  step: string;
  /** How far in it is. A smaller number than before slides back, from the left. */
  depth: number;
  children: ReactNode;
}

/** Several views in the same place, one at a time, such as the steps of a dialog. It grows or shrinks to the next one. */
export function Steps({ step, depth, children }: StepsProps) {
  const frame = useRef<HTMLDivElement>(null);
  const height = useRef<number>(undefined);
  const [shown, setShown] = useState({ step, depth, isBack: false });
  if (shown.step !== step) setShown({ step, depth, isBack: depth < shown.depth });

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => (height.current = entry!.contentRect.height));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const from = height.current;
    const to = frame.current!.offsetHeight;
    if (from === undefined || from === to || matchMedia(CALM).matches) return;
    const growing = frame.current!.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: 260,
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
    });
    return () => growing.cancel();
  }, [step]);

  return (
    <div ref={frame} className="steps">
      <div key={step} className={`cascade ${shown.isBack ? 'from-back' : ''}`}>
        {children}
      </div>
    </div>
  );
}
