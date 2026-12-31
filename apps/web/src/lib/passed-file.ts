import { useLocation } from 'react-router';

// A file that was chosen on one page and belongs to another. A page's address cannot hold a file, and its password must
// not stand in the history of the browser. So both wait here, in memory only, until the next one.

interface Passed {
  key: string;
  file: File;
  password: string;
}

let waiting: Passed | undefined;

/** The state to go to the other page with. */
export function passFile(file: File, password: string): { file: string } {
  waiting = { key: crypto.getRandomValues(new Uint32Array(2)).join('-'), file, password };
  return { file: waiting.key };
}

export function usePassedFile(): Passed | undefined {
  const { state } = useLocation() as { state: { file?: string } | null };
  return state?.file && state.file === waiting?.key ? waiting : undefined;
}
