const SAVED = 'was-inside';

/** Whether someone is signed in here, so that the next visit knows what it is about to show. */
export function rememberInside(isInside: boolean): void {
  try {
    if (isInside) localStorage.setItem(SAVED, 'yes');
    else localStorage.removeItem(SAVED);
  } catch {
    // Storage can be blocked. The page then stays empty for that moment, as on a first visit.
  }
}

export function wasInside(): boolean {
  try {
    return localStorage.getItem(SAVED) === 'yes';
  } catch {
    return false;
  }
}
