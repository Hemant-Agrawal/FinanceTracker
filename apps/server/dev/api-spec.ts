import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { appSpec } from '@/http/app-spec';

// Writes the description of the app's own routes. Run with: npm run api:spec

export const SPEC_FILE = fileURLToPath(new URL('../../../packages/contract/openapi.json', import.meta.url));

/** Formatted like every other file, so `npm run format` leaves it alone. */
export async function specText(): Promise<string> {
  return format(JSON.stringify(appSpec(), null, 2), { ...(await resolveConfig(SPEC_FILE)), parser: 'json' });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(SPEC_FILE, await specText());
  console.log(`Wrote ${SPEC_FILE}`);
}
