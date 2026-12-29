import type { Dashboard } from '@richebutler/contract';
import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCurrentUser } from '@/data/api';
import { entriesOf, PERIODS, SPACINGS, WIDTHS } from '@/dashboards/words';
import { Button } from '@/ui/button';
import { FormButtons, TextChips } from '@/ui/entry-parts';
import { Field, SelectField } from '@/ui/field';
import { t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

type Settings = Omit<Dashboard, 'id' | 'version' | 'cards'>;

interface PageSettingsProps {
  dashboard: Dashboard;
  onDone: (settings: Settings) => void;
  onDelete: () => void;
}

const options = <K extends string>(names: Record<K, string>) =>
  entriesOf(names).map(([value, label]) => ({ value, label }));

/** What counts for the whole page. */
export function PageSettings({ dashboard, onDone, onDelete }: PageSettingsProps) {
  const { spaces } = useCurrentUser();
  const { name, period, spaceId, width, spacing } = dashboard;
  const [settings, setSettings] = useState<Settings>({ name, period, spaceId, width, spacing });
  const change = (part: Partial<Settings>) => setSettings({ ...settings, ...part });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onDone({ ...settings, name: settings.name.trim() || name });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label={t('Name')}
        required
        maxLength={60}
        value={settings.name}
        onChange={event => change({ name: event.target.value })}
      />
      <SelectField
        label={t('Time')}
        hint={t('For all cards that have no time of their own.')}
        value={settings.period}
        onChange={event => change({ period: event.target.value as Settings['period'] })}
      >
        {entriesOf(PERIODS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('Space')}
        value={settings.spaceId ?? ''}
        onChange={event => change({ spaceId: event.target.value || null })}
      >
        <option value="">{t('All my money')}</option>
        {spaces.map(space => (
          <option key={space.id} value={space.id}>
            {spaceTitle(space.name)}
          </option>
        ))}
      </SelectField>
      <TextChips
        legend={t('Width of the page')}
        options={options(WIDTHS)}
        value={settings.width}
        onChange={next => change({ width: next })}
      />
      <TextChips
        legend={t('Room between cards')}
        options={options(SPACINGS)}
        value={settings.spacing}
        onChange={next => change({ spacing: next })}
      />
      <FormButtons label={t('Done')} busy={false} />
      <Button look="quiet" className="self-start text-loss" onClick={onDelete}>
        <Trash2 size={16} aria-hidden="true" />
        {t('Delete this dashboard')}
      </Button>
    </form>
  );
}
