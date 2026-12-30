import type { Category, Space } from '@richebutler/contract';
import { ChevronRight, Plus } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAddCategory, useAllCategories, useChangeCategory, useCurrentUser, useRemoveCategory } from '@/data/api';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { ICONS, STANDARD } from '@/ui/category-icons';
import { Dialog } from '@/ui/dialog';
import { FormButtons, LineInput } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { TagsSection } from '@/pages/tags-section';
import { t } from '@/lib/i18n';
import { categoryTitle, categoryName } from '@/lib/wording';

type Kind = Category['kind'];

const KINDS: { value: Kind; label: string }[] = [
  { value: 'expense', label: t('Spending') },
  { value: 'income', label: t('Income') },
];

/** Every space has categories of its own, so a family can sort its money differently from its members. */
export function CategoriesPage() {
  const { spaces } = useCurrentUser();
  const [kind, setKind] = useState<Kind>('expense');
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('Categories')}</h1>
        <Link to="/rules" className={LINK_BUTTON}>
          {t('Rules')}
        </Link>
      </div>
      <PillTabs label={t('Kind')} value={kind} options={KINDS} onChange={setKind} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {spaces.map(space => (
          <SpaceCategories key={space.id} space={space} kind={kind} />
        ))}
        <TagsSection />
      </div>
    </div>
  );
}

function SpaceCategories({ space, kind }: { space: Space; kind: Kind }) {
  const { data, error } = useAllCategories(space.id);
  const [form, setForm] = useState<{ item?: Category }>();
  const canEdit = space.role !== 'viewer';
  const own = data?.filter(item => item.kind === kind) ?? [];
  const sorted = [...own.filter(item => !item.hidden), ...own.filter(item => item.hidden)];
  return (
    <Section
      title={space.kind === 'private' ? t('Just you') : space.name}
      action={
        canEdit && (
          <Button small onClick={() => setForm({})}>
            <Plus size={14} />
            {t('Add category')}
          </Button>
        )
      }
    >
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton m-4 h-60" />}
      {sorted.map(item => (
        <button
          key={item.id}
          disabled={!canEdit}
          onClick={() => setForm({ item })}
          className="flex w-full items-center gap-3 px-4 py-2 text-left enabled:hover:bg-hover"
        >
          <span className={item.hidden ? 'opacity-50' : ''}>
            <CategoryIcon name={item.name} spaceId={space.id} />
          </span>
          <span className={`min-w-0 flex-1 truncate font-semibold ${item.hidden ? 'text-muted' : ''}`}>
            {categoryTitle(item.name)}
          </span>
          {item.hidden && <span className="text-small text-muted">{t('Hidden')}</span>}
          {canEdit && <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />}
        </button>
      ))}
      <Dialog
        title={
          form?.item
            ? t('Change {name}', { name: categoryTitle(form.item.name) })
            : t('Add {word} category', { word: kind === 'expense' ? t('spending') : t('income') })
        }
        open={form !== undefined}
        onOpenChange={next => !next && setForm(undefined)}
      >
        {form && <CategoryForm spaceId={space.id} kind={kind} item={form.item} onDone={() => setForm(undefined)} />}
      </Dialog>
    </Section>
  );
}

interface CategoryFormProps {
  spaceId: string;
  kind: Kind;
  item?: Category;
  onDone: () => void;
}

function CategoryForm({ spaceId, kind, item, onDone }: CategoryFormProps) {
  const add = useAddCategory(spaceId);
  const change = useChangeCategory(spaceId);
  const remove = useRemoveCategory(spaceId);
  const [name, setName] = useState(item ? categoryTitle(item.name) : '');
  const usual = item?.standardName ? STANDARD[item.standardName] : undefined;
  const [icon, setIcon] = useState(item?.icon ?? usual ?? 'tag');
  const busy = add.isPending || change.isPending || remove.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const saved = categoryName(name);
    if (item) change.mutate({ id: item.id, name: saved, icon }, { onSuccess: onDone });
    else add.mutate({ kind, name: saved, icon }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <CategoryIcon name={categoryName(name) || t('New|category')} icon={icon} />
        <LineInput
          name="name"
          hint={kind === 'expense' ? t('Such as Pets or School fees') : t('Such as Rent or Freelance')}
          maxLength={80}
          value={name}
          onChange={setName}
        />
      </div>
      <IconChoice value={icon} onChange={setIcon} />
      {item && <p className="text-small text-muted">{t('A new name also shows on older transactions.')}</p>}
      <Problem error={add.error ?? change.error ?? remove.error} />
      <FormButtons label={item ? t('Save') : t('Add category')} busy={busy} />
      {item && !item.isFallback && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="text-small text-muted">
            {item.hidden
              ? t('It is hidden, so it is not offered for new transactions.')
              : t(
                  'Hiding keeps it on older transactions and stops offering it. Only one that was never used can be deleted.'
                )}
          </p>
          <div className="flex gap-2">
            <Button
              disabled={busy}
              onClick={() => change.mutate({ id: item.id, hidden: !item.hidden }, { onSuccess: onDone })}
            >
              {item.hidden ? t('Show again') : t('Hide')}
            </Button>
            <Button className="text-loss" disabled={busy} onClick={() => remove.mutate(item.id, { onSuccess: onDone })}>
              {t('Delete')}
            </Button>
          </div>
        </div>
      )}
      {item?.isFallback && (
        <p className="text-small text-muted">
          {t('Everything that fits nowhere else ends up here, so it always stays.')}
        </p>
      )}
    </form>
  );
}

function IconChoice({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const group = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Icon')}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5">
        {Object.entries(ICONS).map(([key, { icon: Icon, label }]) => (
          <label
            key={key}
            title={label}
            className="flex h-10 cursor-pointer items-center justify-center rounded-control border border-line text-muted transition-colors hover:bg-hover hover:text-ink has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={group}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="sr-only"
            />
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
            <span className="sr-only">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
