import type { Category, Space } from '@financetracker/contract';
import { ChevronRight, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAddCategory, useAllCategories, useChangeCategory, useCurrentUser, useRemoveCategory } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { Button, LINK_BUTTON } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { FormButtons, LineInput } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';

type Kind = Category['kind'];

const KINDS: { value: Kind; label: string }[] = [
  { value: 'expense', label: 'Spending' },
  { value: 'income', label: 'Income' },
];

/** Every space has categories of its own, so a family can sort its money differently from its members. */
export function CategoriesPage() {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const [kind, setKind] = useState<Kind>('expense');
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Categories</h1>
        <Link to="/rules" className={LINK_BUTTON}>
          Rules
        </Link>
      </div>
      <PillTabs label="Kind" value={kind} options={KINDS} onChange={setKind} />
      {spaces
        .filter(space => chosen === 'all' || space.id === chosen)
        .map(space => (
          <SpaceCategories key={space.id} space={space} kind={kind} />
        ))}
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
      title={space.kind === 'private' ? 'Just you' : space.name}
      action={
        canEdit && (
          <Button small onClick={() => setForm({})}>
            <Plus size={14} />
            Add category
          </Button>
        )
      }
    >
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton m-4 h-60" />}
      {sorted.map(item => (
        <button
          key={item.id}
          disabled={!canEdit}
          onClick={() => setForm({ item })}
          className="flex w-full items-center gap-3 px-4 py-2 text-left enabled:hover:bg-hover"
        >
          <span className={item.hidden ? 'opacity-50' : ''}>
            <CategoryIcon name={item.name} />
          </span>
          <span className={`min-w-0 flex-1 truncate font-semibold ${item.hidden ? 'text-muted' : ''}`}>
            {item.name}
          </span>
          {item.hidden && <span className="text-small text-muted">Hidden</span>}
          {canEdit && <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />}
        </button>
      ))}
      <Dialog
        title={form?.item ? `Change ${form.item.name}` : `Add ${kind === 'expense' ? 'spending' : 'income'} category`}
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
  const [name, setName] = useState(item?.name ?? '');
  const busy = add.isPending || change.isPending || remove.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (item) change.mutate({ id: item.id, name }, { onSuccess: onDone });
    else add.mutate({ kind, name }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <CategoryIcon name={name.trim() || 'New'} />
        <LineInput
          name="name"
          hint={kind === 'expense' ? 'Such as Pets or School fees' : 'Such as Rent or Freelance'}
          maxLength={80}
          value={name}
          onChange={setName}
        />
      </div>
      {item && <p className="text-small text-muted">A new name also shows on older transactions.</p>}
      <Problem error={add.error ?? change.error ?? remove.error} />
      <FormButtons label={item ? 'Save name' : 'Add category'} busy={busy} />
      {item && !item.isFallback && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="text-small text-muted">
            {item.hidden
              ? 'It is hidden, so it is not offered for new transactions.'
              : 'Hiding keeps it on older transactions and stops offering it. Only one that was never used can be deleted.'}
          </p>
          <div className="flex gap-2">
            <Button
              disabled={busy}
              onClick={() => change.mutate({ id: item.id, hidden: !item.hidden }, { onSuccess: onDone })}
            >
              {item.hidden ? 'Show again' : 'Hide'}
            </Button>
            <Button className="text-loss" disabled={busy} onClick={() => remove.mutate(item.id, { onSuccess: onDone })}>
              Delete
            </Button>
          </div>
        </div>
      )}
      {item?.isFallback && (
        <p className="text-small text-muted">Everything that fits nowhere else ends up here, so it always stays.</p>
      )}
    </form>
  );
}
