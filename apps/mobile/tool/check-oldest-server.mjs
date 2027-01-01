// The generated client refuses an answer that leaves out a required field. So everything the app requires today must
// already be promised by the oldest server it accepts. Usage: check-oldest-server.mjs <openapi.json of that server>
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(path, 'utf8')).components.schemas;
const now = read(new URL('../../../packages/contract/openapi.json', import.meta.url));
const then = read(process.argv[2]);

const missing = Object.entries(now).flatMap(([name, { required = [] }]) =>
  // What the app sends is checked by the server. A kind of answer that is new has no older shape.
  !then[name] || name.endsWith('Input')
    ? []
    : required.filter(field => !then[name].required?.includes(field)).map(field => `${name}.${field}`)
);
if (missing.length > 0) {
  console.error(`An older server does not send ${missing.join(', ')}. Raise oldestServer in lib/version.dart.`);
  process.exit(1);
}
