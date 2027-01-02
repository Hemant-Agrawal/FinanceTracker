import { CALM } from '@/lib/media';

/** What answers to a touch. Links inside a sentence do not, and neither does what is turned off. */
const TOUCHED =
  'button, summary, a[href], [role="button"], [role^="menuitem"], [role="option"], label:has(input[type="radio"], input[type="checkbox"])';
/** A finger that starts to scroll leaves within this time, so nothing lights up on the way. */
const SCROLL_WAIT = 70;
const SPREAD = 450;
const FADE = 250;

/** A soft circle that spreads from where a button was touched. One listener for the whole app. */
export function startRipples(): void {
  document.addEventListener('pointerdown', onDown, { passive: true });
}

function onDown(event: PointerEvent): void {
  if (event.button !== 0 || matchMedia(CALM).matches) return;
  const host = (event.target as Element).closest<HTMLElement>(TOUCHED);
  if (!host || host.matches(':disabled, [aria-disabled="true"], [data-disabled]')) return;
  if (getComputedStyle(host).display === 'inline') return;

  let circle: HTMLElement | undefined;
  const show = () => (circle ??= spread(host, event.clientX, event.clientY));
  const timer = setTimeout(show, event.pointerType === 'mouse' ? 0 : SCROLL_WAIT);
  const stop = new AbortController();
  const end = (last: PointerEvent) => {
    if (last.pointerId !== event.pointerId) return;
    stop.abort();
    clearTimeout(timer);
    // A quick tap ends before the wait is over, and still gets its answer. A scroll does not.
    if (last.type === 'pointerup') show();
    if (circle) fade(circle);
  };
  document.addEventListener('pointerup', end, { signal: stop.signal });
  document.addEventListener('pointercancel', end, { signal: stop.signal });
}

function spread(host: HTMLElement, x: number, y: number): HTMLElement {
  const box = host.getBoundingClientRect();
  const left = x - box.left;
  const top = y - box.top;
  // Reaches the corner that is farthest away.
  const radius = Math.hypot(Math.max(left, box.width - left), Math.max(top, box.height - top));
  const frame = document.createElement('span');
  frame.className = 'ripple';
  frame.ariaHidden = 'true';
  const circle = document.createElement('span');
  circle.style.cssText = `left:${left - radius}px;top:${top - radius}px;width:${2 * radius}px;height:${2 * radius}px`;
  frame.append(circle);
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.append(frame);
  circle.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
    duration: SPREAD,
    easing: 'cubic-bezier(0.2, 0, 0, 1)',
  });
  return frame;
}

function fade(frame: HTMLElement): void {
  const fading = frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, delay: 120, fill: 'forwards' });
  fading.onfinish = () => frame.remove();
}
