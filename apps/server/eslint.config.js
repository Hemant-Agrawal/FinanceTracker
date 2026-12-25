import tseslint from 'typescript-eslint';

export default tseslint.config({ ignores: ['dist', 'drizzle'] }, ...tseslint.configs.recommended, {
  // Business rules stay usable from the API, the AI connection and the worker alike.
  files: ['src/core/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: ['@nestjs/*', 'express', '@/http/*', 'better-auth', 'better-auth/node'] },
    ],
  },
});
