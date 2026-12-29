import type { z } from 'zod';

/** For everything that has no message of its own. Nobody should have to read "expected number, received string". */
export const plainWords: z.core.$ZodErrorMap = issue => {
  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined || issue.input === null) return 'Something is missing. Fill in every field.';
      return issue.expected === 'number' || issue.expected === 'int' ? 'Enter a number.' : undefined;
    case 'too_big':
      return issue.origin === 'string'
        ? `This text is too long. Use at most ${issue.maximum} characters.`
        : issue.origin === 'array'
          ? 'That is too many at once.'
          : 'This number is too large.';
    case 'too_small':
      return issue.origin === 'string' || issue.origin === 'array'
        ? 'Something is missing. Fill in every field.'
        : 'This number is too small.';
    default:
      return undefined;
  }
};

type Issue = z.core.$ZodIssue;
const OTHER = 'Something is not filled in correctly. Check every field.';

/** When none of several shapes fits, the one that came closest says what is wrong. */
function closest(issue: Issue): Issue {
  if (issue.code !== 'invalid_union' || issue.errors.length === 0) return issue;
  const best = [...issue.errors].sort((a, b) => a.length - b.length || depth(b) - depth(a))[0]!;
  const inner = best[0];
  return inner ? closest({ ...inner, path: [...issue.path, ...inner.path] } as Issue) : issue;
}
const depth = (issues: Issue[]) => Math.max(0, ...issues.map(issue => issue.path.length));

/** The first thing that is wrong, in words for a person. */
export function explain(error: z.ZodError): { path: string; message: string } {
  const issue = closest(error.issues[0]!);
  const isTechnical = /^(Invalid|Expected|Unrecognized|Too (big|small))\b/.test(issue.message);
  return { path: issue.path.join('.'), message: isTechnical ? OTHER : issue.message };
}
