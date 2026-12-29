import { build } from 'esbuild';

// Everything goes into the output files, so the server runs without a node_modules folder.
await build({
  entryPoints: ['src/main.ts', 'src/cli.ts'],
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  // Some libraries still use require(), which ES modules do not have on their own.
  banner: {
    js: "import { createRequire as nodeRequire } from 'node:module'; const require = nodeRequire(import.meta.url);",
  },
  // Optional parts of Nest and pg that we do not use. They check for these and carry on without them.
  external: ['@nestjs/microservices', '@nestjs/websockets', 'class-transformer', 'class-validator', 'pg-native'],
  logLevel: 'info',
});
