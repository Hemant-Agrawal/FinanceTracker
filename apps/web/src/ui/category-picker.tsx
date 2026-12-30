import { Plus, Search } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useOftenUsed } from '@/data/api';
import { t } from '@/lib/i18n';
import { categoryName, categoryTitle } from '@/lib/wording';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';

const BADGES = 5;

interface CategoryPickerProps {
  kind: 'expense' | 'income';
  spaceId: string | undefined;
  names: string[] | undefined;
  value: string;
  /** A few words under the list. */
  hint?: string;
  onChange: (name: string) => void;
  /** Saves a new category. Left out where none can be added. */
  onAdd?: (name: string, done: () => void) => void;
}

/** The few used most, to tap. Any other is found by typing, and one that is missing is added right there. */
export function CategoryPicker({ kind, spaceId, names: offered, value, hint, onChange, onAdd }: CategoryPickerProps) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const often = useOftenUsed(spaceId, kind);
  const [text, setText] = useState('');
  const [isOpen, setOpen] = useState(false);
  const [at, setAt] = useState(0);

  // One that was hidden since is still the one of this transaction.
  const names = offered && value && !offered.includes(value) ? [...offered, value] : (offered ?? []);
  const few = [...new Set([...often.filter(name => names.includes(name)), ...names])].slice(0, BADGES);
  const badges = value && !few.includes(value) ? [...few, value] : few;

  const typed = text.trim().toLowerCase();
  const found = names.filter(name => categoryTitle(name).toLowerCase().includes(typed));
  const isNew = onAdd && typed !== '' && !names.some(name => categoryTitle(name).toLowerCase() === typed);
  const count = found.length + (isNew ? 1 : 0);

  const close = () => {
    setOpen(false);
    setText('');
    setAt(0);
  };
  const choose = (index: number) => {
    const name = found[index];
    if (name) {
      onChange(name);
      close();
    } else if (isNew) {
      const added = categoryName(text);
      onAdd(added, () => {
        onChange(added);
        close();
      });
    }
  };
  const move = (index: number) => {
    setOpen(true);
    setAt(index);
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };
  const press = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (count > 0) move(isOpen ? (at + (event.key === 'ArrowDown' ? 1 : count - 1)) % count : 0);
    } else if (event.key === 'Enter' && (isOpen || typed)) {
      // Chooses instead of sending the whole form.
      event.preventDefault();
      if (count > 0) choose(at);
    } else if (event.key === 'Escape' && isOpen) {
      close();
    }
  };
  const option = (index: number) => ({
    id: `${id}${index}`,
    role: 'option',
    'aria-selected': index === at,
    // Keeps the focus in the field, which would close the list otherwise.
    onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
    onMouseMove: () => index !== at && setAt(index),
    onClick: () => choose(index),
    className: `flex min-h-(--control-h) cursor-pointer items-center gap-2.5 rounded-control px-2 py-1 ${index === at ? 'bg-hover' : ''}`,
  });
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Category')}</legend>
      {!offered && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-20" />}
      {offered && (
        <div className="flex flex-wrap gap-2">
          {badges.map(name => (
            <Chip key={name} type="radio" name={id} checked={value === name} onChange={() => onChange(name)}>
              <CategoryIcon name={name} spaceId={spaceId} small />
              {categoryTitle(name)}
            </Chip>
          ))}
          <div className="relative min-w-52 flex-1">
            <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input
              role="combobox"
              aria-label={t('Search categories')}
              aria-expanded={isOpen}
              aria-controls={`${id}list`}
              aria-autocomplete="list"
              aria-activedescendant={isOpen && count > 0 ? `${id}${at}` : undefined}
              placeholder={onAdd ? t('Search or add a category') : t('Search categories')}
              autoComplete="off"
              maxLength={80}
              value={text}
              onChange={event => {
                setText(event.target.value);
                setOpen(true);
                setAt(0);
              }}
              onClick={() => setOpen(true)}
              onKeyDown={press}
              onBlur={close}
              className="h-(--control-h) w-full rounded-full border border-field-line bg-surface pr-3 pl-9 placeholder:text-muted max-md:text-base"
            />
            {isOpen && (
              <ul
                ref={list}
                id={`${id}list`}
                role="listbox"
                aria-label={t('Categories')}
                className="float-enter absolute inset-x-0 top-full z-20 mt-1.5 max-h-60 overflow-y-auto rounded-card border border-line bg-surface p-1.5 shadow-float"
              >
                {found.map((name, index) => (
                  <li key={name} {...option(index)}>
                    <CategoryIcon name={name} spaceId={spaceId} small />
                    <span className="min-w-0 flex-1 truncate font-medium">{categoryTitle(name)}</span>
                  </li>
                ))}
                {isNew && (
                  <li {...option(found.length)}>
                    <Plus size={16} aria-hidden="true" className="mx-1.5 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1 truncate font-medium text-accent">
                      {t('Add “{name}”', { name: text.trim() })}
                    </span>
                  </li>
                )}
                {count === 0 && <li className="px-2 py-1.5 text-muted">{t('No category fits.')}</li>}
              </ul>
            )}
          </div>
        </div>
      )}
      {hint && (
        <p role="status" className="mt-1.5 text-small text-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
