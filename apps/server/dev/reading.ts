import { spawn, spawnSync } from 'node:child_process';
import { DEV_ENV } from './settings';

// Starts the text recognition beside the app, so that bills and scans can be read during development. Everything else
// works without it, so a computer without Docker only gets a message.
const NAME = 'richebutler-dev-ml';
const IMAGE = process.env.ML_IMAGE ?? 'ghcr.io/hemant-agrawal/richebutler-ml:latest';
const { port } = new URL(DEV_ENV.ML_URL);

/** Stays open, because the other parts of `npm run dev` stop when one of them ends. */
const wait = (why: string) => {
  console.log(`Bills and scans cannot be read: ${why}`);
  setInterval(() => {}, 1 << 30);
};

const isThere = await fetch(`${DEV_ENV.ML_URL}/ping`).then(
  answer => answer.ok,
  () => false
);
if (isThere) {
  console.log('Text recognition runs already.');
  setInterval(() => {}, 1 << 30);
} else if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  wait('Docker is not running.');
} else {
  const child = spawn('docker', ['run', '--rm', '--name', NAME, '-p', `127.0.0.1:${port}:3003`, IMAGE], {
    stdio: 'inherit',
  });
  const stop = () => {
    spawnSync('docker', ['stop', NAME], { stdio: 'ignore' });
    process.exit();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  child.on('exit', code => wait(`the container stopped with code ${code}.`));
}
