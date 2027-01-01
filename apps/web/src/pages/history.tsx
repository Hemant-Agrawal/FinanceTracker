import { Search, Sparkles } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Navigate } from 'react-router';
import { useCurrentUser, type HistoryFilter } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { t } from '@/lib/i18n';
import { HistoryScroll } from '@/pages/history-list';
import { FilterPill } from '@/ui/filter-pill';
import { PeriodPicker } from '@/ui/period-picker';
import { SpacePills } from '@/ui/space-pills';

/** What people look for, with the first parts of the actions that belong to it. */
interface Area {
  label: string;
  parts: string[];
}

const OWN_AREAS: Area[] = [
  { label: t('Transactions'), parts: ['transaction', 'file', 'import', 'statement', 'file_password', 'review'] },
  { label: t('Accounts'), parts: ['account', 'check'] },
  { label: t('Cards'), parts: ['vault', 'reward'] },
  { label: t('Bills and budgets'), parts: ['bill', 'budget', 'goal'] },
  { label: t('Investments and loans'), parts: ['asset', 'holding', 'holdings', 'cas', 'demat', 'broker', 'trades'] },
  { label: t('Splitting'), parts: ['split'] },
  { label: t('Categories and rules'), parts: ['category', 'rule', 'tag'] },
  { label: t('People'), parts: ['space', 'invite', 'member', 'connection', 'handover'] },
  {
    label: t('Login and access'),
    parts: ['user', 'reset', 'two_factor', 'passkey', 'ai', 'api_key', 'message_key', 'gmail', 'data'],
  },
];

const SERVER_AREAS: Area[] = [
  { label: t('Logins'), parts: ['user', 'reset'] },
  { label: t('Features'), parts: ['feature'] },
  { label: t('Backups'), parts: ['backup'] },
  { label: t('Email'), parts: ['email'] },
  { label: t('Reading files'), parts: ['reader'] },
  { label: t('Server'), parts: ['server', 'secret'] },
];

/** Who changed what about the own money, and how it was before. */
export function HistoryPage() {
  const space = useChosenSpace();
  return (
    <Log
      title={t('History')}
      about={t('Every change with who made it, when, and how it was before. Nobody can edit or delete these lines.')}
      areas={OWN_AREAS}
      filter={{ space }}
    />
  );
}

/** What was done to the server and to logins. */
export function AuditLogPage() {
  const { role } = useCurrentUser();
  if (role !== 'admin') return <Navigate to="/" replace />;
  return (
    <Log
      title={t('Audit log')}
      about={t('What was done to this server and to logins. It never shows anyone’s money.')}
      areas={SERVER_AREAS}
      filter={{ ofServer: true }}
    />
  );
}

interface LogProps {
  title: string;
  about: string;
  areas: Area[];
  filter: HistoryFilter;
}

function Log({ title, about, areas, filter }: LogProps) {
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [byAi, setByAi] = useState(false);
  const [period, setPeriod] = useState({ from: '', to: '' });
  // Typing stays quick while the list catches up.
  const search = useDeferredValue(text);
  const area = areas.filter(item => chosen.includes(item.label)).flatMap(item => item.parts);
  const isFiltered = text !== '' || chosen.length > 0 || byAi || period.from !== '' || period.to !== '';
  return (
    <div className="page-wide flex flex-col gap-3 md:tall:h-full">
      <div>
        <h1 className="flex min-h-(--control-h) items-center text-title font-bold">{title}</h1>
        <p className="text-muted">{about}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1">
          <span className="sr-only">{t('Search history')}</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder={t('Search what changed, a name or a person')}
            maxLength={100}
            value={text}
            onChange={event => setText(event.target.value)}
            className="h-(--control-h) w-full rounded-control border border-field-line bg-surface pr-3 pl-8 placeholder:text-muted max-md:text-base"
          />
        </label>
        <PeriodPicker {...period} onChange={setPeriod} />
        {!filter.ofServer && <SpacePills />}
      </div>
      <div
        role="group"
        aria-label={t('Quick filters')}
        className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto md:flex-wrap"
      >
        {areas.map(({ label }) => {
          const on = chosen.includes(label);
          return (
            <FilterPill
              key={label}
              toggles
              on={on}
              onClick={() => setChosen(on ? chosen.filter(item => item !== label) : [...chosen, label])}
            >
              {label}
            </FilterPill>
          );
        })}
        {!filter.ofServer && (
          <FilterPill toggles on={byAi} onClick={() => setByAi(!byAi)}>
            <Sparkles size={14} aria-hidden="true" />
            {t('By AI assistants')}
          </FilterPill>
        )}
        {isFiltered && (
          <button
            type="button"
            className="h-(--control-h-small) shrink-0 px-1 font-semibold text-accent underline-offset-4 hover:underline"
            onClick={() => {
              setText('');
              setChosen([]);
              setByAi(false);
              setPeriod({ from: '', to: '' });
            }}
          >
            {t('Clear all')}
          </button>
        )}
      </div>
      <HistoryScroll
        filter={{ ...filter, search, area, via: byAi ? 'ai' : undefined, ...period }}
        showSpace={!filter.ofServer && filter.space === 'all'}
        className="max-md:h-[70dvh] md:min-h-60 md:flex-1"
      />
    </div>
  );
}
