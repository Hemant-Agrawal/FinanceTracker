import { X } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { Button } from '@/ui/button';
import { t } from '@/lib/i18n';

const MOST = 10;
const SHOWN = 8;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** A tag as it is shown everywhere. */
export function TagMark({ name }: { name: string }) {
  return (
    <span className="inline-block max-w-40 truncate rounded-full bg-hover px-2 text-small font-medium text-muted">
      {name}
    </span>
  );
}

interface TagInputProps {
  value: string[];
  /** Ones used before, to tap instead of typing. */
  known: string[];
  onChange: (next: string[]) => void;
}

/** Any words of one's own. Enter or a comma ends one. */
export function TagInput({ value, known, onChange }: TagInputProps) {
  const id = useId();
  const [text, setText] = useState('');
  const typed = text.trim();
  const add = (name: string) => {
    setText('');
    const clean = name.replace(/^#+/, '').trim().slice(0, 40);
    if (clean && value.length < MOST && !value.some(item => same(item, clean))) onChange([...value, clean]);
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && typed) {
      event.preventDefault();
      add(typed);
    }
    if (event.key === 'Backspace' && !text && value.length > 0) onChange(value.slice(0, -1));
  };
  const offered = known
    .filter(name => !value.some(item => same(item, name)))
    .filter(name => !typed || name.toLowerCase().includes(typed.toLowerCase()))
    .slice(0, SHOWN);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {t('Tags')}
      </label>
      <div className="flex min-h-(--control-h) flex-wrap items-center gap-1.5 rounded-control border border-field-line bg-surface px-2 py-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
        {value.map(name => (
          <span
            key={name}
            className="inline-flex items-center rounded-full bg-accent-soft pl-2.5 font-medium text-accent"
          >
            <span className="max-w-40 truncate">{name}</span>
            <button
              type="button"
              aria-label={t('Take off {name}', { name })}
              onClick={() => onChange(value.filter(item => item !== name))}
              className="flex size-7 items-center justify-center rounded-full hover:bg-hover"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          maxLength={41}
          disabled={value.length >= MOST}
          placeholder={value.length === 0 ? t('Such as Goa trip') : ''}
          autoComplete="off"
          enterKeyHint="done"
          onChange={event => {
            const next = event.target.value;
            // Phones often have no Enter that a page can see, but every one has a comma.
            if (next.includes(',')) add(next.replace(/,.*$/, ''));
            else setText(next);
          }}
          onKeyDown={press}
          onBlur={() => typed && add(typed)}
          className="h-7 min-w-24 flex-1 bg-transparent px-1 outline-none placeholder:text-muted max-md:text-base"
        />
      </div>
      {offered.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {offered.map(name => (
            <Button
              key={name}
              small
              // Before the field loses focus, which would add what was typed so far.
              onMouseDown={event => event.preventDefault()}
              onClick={() => add(name)}
              className="rounded-full font-medium text-muted"
            >
              {name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
