import { translated } from '@/phone-reader/i18n';
import { problemOf, tasks } from '@/phone-reader/tasks';

declare global {
  interface Window {
    /** Made by the app. Takes one text at a time. */
    Phone: { postMessage(text: string): void };
    reader: typeof reader;
  }
}

/** Longer texts are slow to hand over in one piece. */
const PIECE = 500_000;

let pieces: Uint8Array<ArrayBuffer>[] = [];
let held = new File([], '');

const reader = {
  /** The next bytes of a file, as base64. */
  add(piece: string) {
    pieces.push(Uint8Array.from(atob(piece), letter => letter.charCodeAt(0)));
  },
  /** The bytes so far are this file. */
  hold(name: string, type: string) {
    held = new File(pieces, name, { type });
    pieces = [];
  },
  run(id: number, task: keyof typeof tasks, given: never) {
    (tasks[task](held, given) as Promise<unknown>)
      .then(
        answer => ({ answer }),
        (error: unknown) => {
          const problem = problemOf(error);
          return { problem: { ...problem, message: translated(problem.message) } };
        }
      )
      .then(result => {
        const text = JSON.stringify(result);
        for (let at = 0; at < text.length; at += PIECE) {
          const isLast = at + PIECE >= text.length;
          window.Phone.postMessage(JSON.stringify({ id, isLast, text: text.slice(at, at + PIECE) }));
        }
      });
  },
};
window.reader = reader;

// A page that nobody sees gets no frames, and drawing a page of a PDF waits for one.
const frames = new MessageChannel();
const waiting: FrameRequestCallback[] = [];
frames.port1.onmessage = () => waiting.shift()?.(performance.now());
window.requestAnimationFrame = callback => {
  waiting.push(callback);
  frames.port2.postMessage(null);
  return 0;
};

window.Phone.postMessage(JSON.stringify({ id: 0, isLast: true, text: '{}' }));
