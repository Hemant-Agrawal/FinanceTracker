import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { t } from '@/lib/i18n';
import { HistoryList } from '@/pages/history-list';
import { PillTabs } from '@/ui/pill-tabs';
import { SpacePills } from '@/ui/space-pills';

/** Who changed what, and how it was before. */
export function HistoryPage() {
  const { role } = useCurrentUser();
  const space = useChosenSpace();
  const [params, setParams] = useSearchParams();
  const ofServer = role === 'admin' && params.get('show') === 'server';
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <h1 className="flex min-h-(--control-h) items-center text-title font-bold">{t('History')}</h1>
      <p className="text-muted">
        {t('Every change with who made it, when, and how it was before. Nobody can edit or delete these lines.')}
      </p>
      {role === 'admin' && (
        <PillTabs
          label={t('Show')}
          value={ofServer ? 'server' : 'money'}
          options={[
            { value: 'money', label: t('Your money') },
            { value: 'server', label: t('This server') },
          ]}
          onChange={next => setParams(next === 'server' ? { show: next } : {})}
        />
      )}
      {!ofServer && <SpacePills />}
      <HistoryList key={ofServer ? 'server' : space} space={space} ofServer={ofServer} showSpace={space === 'all'} />
    </div>
  );
}
