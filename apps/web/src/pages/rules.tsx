import { Columns } from '@/ui/page';
import type { Rule } from '@richebutler/contract';
import { Plus, Wand2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAddRule, useApplyRule, useCategories, useCurrentUser, useRemoveRule, useRules } from '@/data/api';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { FormButtons, TextChips } from '@/ui/entry-parts';
import { CategoryPicker } from '@/ui/category-picker';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

/** What always goes into the same category, for statements and bank messages. */
export function RulesPage() {
  const { spaces } = useCurrentUser();
  const { data, error } = useRules('all');
  const [adding, setAdding] = useState(false);
  const editable = spaces.filter(item => item.role !== 'viewer');
  const shown = spaces.filter(item => data?.some(rule => rule.spaceId === item.id));
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('Rules')}</h1>
        {editable.length > 0 && (
          <Button look="main" onClick={() => setAdding(true)}>
            <Plus size={16} />
            {t('Add rule')}
          </Button>
        )}
      </div>
      <p className="max-w-prose text-muted">
        {t(
          'Statements and bank messages are sorted by these first. When several fit, the one with the longest text wins.'
        )}
      </p>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Wand2} title={t('Sort it once, never again')}>
            {t(
              'For example: whatever says “Kumar Stores” goes into Groceries. You can also tick “Always” while you check new payments.'
            )}
          </Message>
        </div>
      )}
      {shown.length > 0 && (
        <Columns>
          {shown.map(space => (
            <Section key={space.id} title={space.kind === 'private' ? t('Just you') : space.name}>
              {data!
                .filter(rule => rule.spaceId === space.id)
                .map(rule => (
                  <RuleRow key={rule.id} rule={rule} canEdit={space.role !== 'viewer'} />
                ))}
            </Section>
          ))}
        </Columns>
      )}
      <Dialog title={t('Add rule')} open={adding} onOpenChange={setAdding}>
        <RuleForm onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

function RuleRow({ rule, canEdit }: { rule: Rule; canEdit: boolean }) {
  const remove = useRemoveRule();
  const apply = useApplyRule();
  const [note, setNote] = useState<string>();
  const sortOlder = () =>
    apply.mutate(
      { id: rule.id, trial: true },
      {
        onSuccess: ({ count }) => {
          if (count === 0) return setNote(t('Everything older is already sorted like this.'));
          const many = count === 1 ? t('1 older transaction') : t('{count} older transactions', { count });
          if (!window.confirm(t('Change {many} to {category}?', { many, category: categoryTitle(rule.category) })))
            return;
          apply.mutate({ id: rule.id, trial: false }, { onSuccess: () => setNote(t('Changed {many}.', { many })) });
        },
      }
    );
  const busy = remove.isPending || apply.isPending;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
      <CategoryIcon name={rule.category} spaceId={rule.spaceId} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold break-words">“{rule.text}”</p>
        <p className="text-small text-muted">
          {rich('{word} into {category}', {
            word: rule.kind === 'income' ? t('Money in goes') : t('Goes'),
            category: categoryTitle(rule.category),
          })}
          {rule.rename && t(', and is called {rename}', { rename: rule.rename })}
        </p>
        {note && (
          <p role="status" className="text-small">
            {note}
          </p>
        )}
        <Problem error={remove.error ?? apply.error} />
      </div>
      {canEdit && (
        <div className="flex gap-2 max-sm:pl-12">
          <Button small disabled={busy} onClick={sortOlder}>
            {t('Sort older ones')}
          </Button>
          <Button
            small
            disabled={busy}
            aria-label={t('Delete the rule for {text}', { text: rule.text })}
            onClick={() => remove.mutate(rule.id)}
          >
            {t('Delete')}
          </Button>
        </div>
      )}
    </div>
  );
}

function RuleForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const editable = spaces.filter(item => item.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(editable[0]?.id ?? '');
  const [kind, setKind] = useState<Rule['kind']>('expense');
  const [category, setCategory] = useState('');
  const [problem, setProblem] = useState<string>();
  const categories = useCategories(spaceId);
  const add = useAddRule();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!category) return setProblem(t('Choose a category.'));
    setProblem(undefined);
    const rename = String(data.get('rename')).trim() || null;
    add.mutate({ spaceId, kind, text: String(data.get('text')), category, rename }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TextChips
        legend={t('For what?')}
        value={kind}
        onChange={next => {
          setKind(next);
          setCategory('');
        }}
        options={[
          { value: 'expense', label: t('Money out') },
          { value: 'income', label: t('Money in') },
        ]}
      />
      <Field
        label={t('When it says')}
        name="text"
        required
        minLength={2}
        maxLength={100}
        autoComplete="off"
        placeholder={t('Kumar Stores')}
        hint={t('A part of what the bank writes is enough. Capital letters do not matter.')}
      />
      <CategoryPicker
        kind={kind}
        spaceId={spaceId}
        names={categories.data?.[kind]}
        value={category}
        onChange={setCategory}
      />
      <Field
        label={t('Call it (optional)')}
        name="rename"
        maxLength={200}
        autoComplete="off"
        placeholder={t('Vegetables')}
      />
      {editable.length > 1 && (
        <SelectField label={t('Space')} value={spaceId} onChange={event => setSpaceId(event.target.value)}>
          {editable.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      )}
      <Problem error={problem ?? categories.error ?? add.error} />
      <FormButtons label={t('Add rule')} busy={add.isPending} />
    </form>
  );
}
