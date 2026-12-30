import { Fragment, type ReactNode } from 'react';

/** Bold words, and links as links. Everything else stays text, so nothing in it can become a part of the page. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g).map((part, index) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(part)) {
      return (
        <code key={index} className="rounded bg-hover px-1">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/.exec(part);
    if (!link) return <Fragment key={index}>{part}</Fragment>;
    return (
      <a
        key={index}
        href={link[2]}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-accent hover:underline"
      >
        {link[1]}
      </a>
    );
  });
}

/** The few parts of Markdown that a list of changes needs: headings, points and plain lines. */
export function Notes({ text }: { text: string }) {
  const blocks: { kind: 'heading' | 'list' | 'line'; lines: string[] }[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const kind = /^#+\s/.test(line) ? 'heading' : /^[-*]\s/.test(line) ? 'list' : 'line';
    const last = blocks.at(-1);
    const words = line.replace(/^(#+|[-*])\s+/, '');
    if (kind === 'list' && last?.kind === 'list') last.lines.push(words);
    else blocks.push({ kind, lines: [words] });
  }
  return (
    <div className="flex flex-col gap-2 wrap-anywhere">
      {blocks.map(({ kind, lines }, index) =>
        kind === 'list' ? (
          <ul key={index} className="flex list-disc flex-col gap-1 pl-5">
            {lines.map((line, at) => (
              <li key={at}>{inline(line)}</li>
            ))}
          </ul>
        ) : (
          <p key={index} className={kind === 'heading' ? 'mt-1 font-semibold' : ''}>
            {inline(lines[0]!)}
          </p>
        )
      )}
    </div>
  );
}
