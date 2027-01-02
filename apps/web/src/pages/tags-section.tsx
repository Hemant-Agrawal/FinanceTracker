import type { Tag } from '@richebutler/contract';
import { ChevronRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useRemoveTag, useRenameTag, useTags } from '@/data/api';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { t } from '@/lib/i18n';
import { Skeleton } from '@/ui/skeleton';

/** Tags appear by using them. Here they can only be put in order. */
export function TagsSection() {
  const { spaces } = useCurrentUser();
  const { data, error } = useTags('all');
  const [chosen, setChosen] = useState<Tag>();
  const homeOf = (tag: Tag) => spaces.find(item => item.id === tag.spaceId);
  return (
    <Section title={t('Tags')}>
      <p className="px-4 py-3 text-muted">
        {t(
          'Your own marks across categories, such as a trip or a project. Add them to a transaction from its details.'
        )}
      </p>
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <Skeleton inset count={2} />}
      {data?.map(tag => {
        const home = homeOf(tag);
        return (
          <button
            key={tag.id}
            disabled={home?.role === 'viewer'}
            onClick={() => setChosen(tag)}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left enabled:hover:bg-hover"
          >
            <span className="min-w-0 flex-1 truncate font-semibold">{tag.name}</span>
            <span className="text-small text-muted">
              {tag.count === 1 ? t('1 transaction') : t('{count} transactions', { count: tag.count })}
              {home?.kind === 'family' && `, ${home.name}`}
            </span>
            {home?.role !== 'viewer' && <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />}
          </button>
        );
      })}
      <Dialog
        title={chosen?.name ?? ''}
        open={chosen !== undefined}
        onOpenChange={open => !open && setChosen(undefined)}
      >
        {chosen && <TagForm key={chosen.id} tag={chosen} onDone={() => setChosen(undefined)} />}
      </Dialog>
    </Section>
  );
}

function TagForm({ tag, onDone }: { tag: Tag; onDone: () => void }) {
  const rename = useRenameTag();
  const remove = useRemoveTag();
  const busy = rename.isPending || remove.isPending;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name'));
    rename.mutate({ id: tag.id, name }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Link to={`/transactions?${new URLSearchParams({ tag: tag.name })}`} className="font-semibold text-accent">
        {t('See its transactions')}
      </Link>
      <Field
        label={t('Name')}
        name="name"
        required
        maxLength={40}
        defaultValue={tag.name}
        hint={t('With the name of another tag, the two become one.')}
      />
      <Problem error={rename.error ?? remove.error} />
      <FormButtons label={t('Save name')} busy={busy} />
      <Button
        look="quiet"
        className="self-start text-loss"
        disabled={busy}
        onClick={() => remove.mutate(tag.id, { onSuccess: onDone })}
      >
        {t('Delete tag')}
      </Button>
    </form>
  );
}
