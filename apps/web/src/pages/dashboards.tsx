import type { Dashboard, DashboardCard } from '@richebutler/contract';
import {
  ChevronDown,
  Copy,
  LayoutDashboard,
  MoveDown,
  MoveUp,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import {
  useCategoriesIn,
  useCreateDashboard,
  useCurrentUser,
  useDashboard,
  useDashboards,
  useRemoveDashboard,
} from '@/data/api';
import { ColourNames } from '@/dashboards/colours';
import { CardEditor } from '@/dashboards/card-editor';
import { CardView, type PageOf } from '@/dashboards/card-view';
import { EditGrid, PhoneGrid, StillGrid } from '@/dashboards/grid';
import { bottomOf, inOrder, moved, PAGE_WIDTHS, tidied } from '@/dashboards/layout';
import { PageSettings } from '@/dashboards/page-settings';
import { emptyDashboard, exampleDashboard, newCard, newCardId } from '@/dashboards/templates';
import { useDraft } from '@/dashboards/use-draft';
import { entriesOf, PERIODS, titleOf } from '@/dashboards/words';
import { RequestError } from '@/lib/http';
import { PHONE, useMedia } from '@/lib/media';
import { useNamed } from '@/lib/use-named';
import { NotFoundPage } from '@/pages/not-found';
import { Button } from '@/ui/button';
import { ChoiceMenu } from '@/ui/choice-menu';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Skeleton } from '@/ui/skeleton';
import { t } from '@/lib/i18n';
import { Here } from '@/layout/trail';

const MOST_CARDS = 40;
const Loading = () => <Skeleton look="chart" />;

/** Opens the first one, or offers to make one. */
export function DashboardsPage() {
  const { features } = useCurrentUser();
  const { data, error } = useDashboards();
  if (!features.reports) return <NotFoundPage />;
  if (error) return <Problem error={error} />;
  if (!data) return <Loading />;
  if (data[0]) return <Navigate to={`/dashboards/${data[0].id}`} replace />;
  return <FirstDashboard />;
}

function FirstDashboard() {
  const create = useCreateDashboard();
  const navigate = useNavigate();
  const start = (make: typeof emptyDashboard) =>
    create.mutate(make(t('My dashboard')), {
      onSuccess: ({ id }) => navigate(`/dashboards/${id}`),
    });
  return (
    <div className="page-wide flex flex-col gap-4">
      <h1 className="text-title font-bold">{t('Custom dashboards')}</h1>
      <div className="rounded-card border border-line bg-surface">
        <Message
          icon={LayoutDashboard}
          title={t('Put your own page together')}
          action={
            <div className="flex flex-wrap gap-2">
              <Button look="main" disabled={create.isPending} onClick={() => start(exampleDashboard)}>
                {t('Start with an example')}
              </Button>
              <Button disabled={create.isPending} onClick={() => start(emptyDashboard)}>
                {t('Start empty')}
              </Button>
            </div>
          }
        >
          {t(
            'Choose numbers and charts, and give each card the place and size you want. Only you see your dashboards.'
          )}
        </Message>
        <Problem error={create.error} />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { features } = useCurrentUser();
  const list = useDashboards();
  const id = useNamed(list.data);
  const { data, error } = useDashboard(id ?? undefined);
  if (!features.reports || id === null) return <NotFoundPage />;
  if (!data) return (error ?? list.error) ? <Problem error={error ?? list.error} /> : <Loading />;
  return <OneDashboard key={id} saved={data} />;
}

/** The card being changed, or a new one. */
type Editing = { card: DashboardCard; isNew: boolean };

function OneDashboard({ saved }: { saved: Dashboard }) {
  const { draft, change, undo, error, retry } = useDraft(saved);
  const { spaces } = useCurrentUser();
  const isPhone = useMedia(PHONE);
  const [isEditing, setEditing] = useState(saved.cards.length === 0);
  const [editing, setCard] = useState<Editing>();
  const [showSettings, setShowSettings] = useState(false);
  const remove = useRemoveDashboard();
  const navigate = useNavigate();

  // Someone can have left the space this was made for.
  const own = spaces.find(space => space.id === draft.spaceId)?.id;
  const page: PageOf = { period: draft.period, space: own ?? 'all' };
  const { cards } = draft;
  const categories = useCategoriesIn(page.space)
    .map(item => item.name)
    .join('\n');
  const names = useMemo(() => categories.split('\n'), [categories]);

  const add = () => {
    setEditing(true);
    setCard({ card: newCard({ y: bottomOf(cards) }), isNew: true });
  };
  const keep = (card: DashboardCard) => {
    const others = cards.filter(item => item.id !== card.id);
    // The changed one goes first, so it gets the place it asks for and the others make room.
    const order = new Map([card, ...others].map((item, index) => [item.id, index]));
    const next = tidied([card, ...others].sort((a, b) => a.y - b.y || order.get(a.id)! - order.get(b.id)!));
    change({ cards: next });
    setCard(undefined);
  };
  const actionsFor = (card: DashboardCard) => {
    const name = titleOf(card);
    const place = inOrder(cards).findIndex(item => item.id === card.id);
    const button = (label: string, Icon: typeof Copy, run: () => void, disabled = false) => (
      <Button small icon look="quiet" aria-label={`${label}: ${name}`} title={label} disabled={disabled} onClick={run}>
        <Icon size={16} aria-hidden="true" />
      </Button>
    );
    return (
      <>
        {isPhone && button(t('Move up'), MoveUp, () => change({ cards: moved(cards, card.id, -1) }), place === 0)}
        {isPhone &&
          button(
            t('Move down'),
            MoveDown,
            () => change({ cards: moved(cards, card.id, 1) }),
            place === cards.length - 1
          )}
        {button(t('Change'), Pencil, () => setCard({ card, isNew: false }))}
        {!isPhone &&
          button(
            t('Copy'),
            Copy,
            () => change({ cards: tidied([...cards, { ...card, id: newCardId(), y: bottomOf(cards) }]) }),
            cards.length >= MOST_CARDS
          )}
        {button(t('Remove'), Trash2, () => change({ cards: tidied(cards.filter(item => item.id !== card.id)) }))}
      </>
    );
  };
  const show = (card: DashboardCard) => (
    <CardView card={card} page={page} isStill={isEditing} actions={isEditing && actionsFor(card)} />
  );
  const grid = { cards, spacing: draft.spacing, children: show };

  return (
    <ColourNames value={names}>
      <div className="mx-auto flex flex-col gap-3 pb-4" style={{ maxWidth: PAGE_WIDTHS[draft.width] }}>
        <div className="flex flex-wrap items-center gap-2">
          <Chooser current={draft} />
          <span className="flex-1" />
          {isEditing ? (
            <>
              <Button icon aria-label={t('Undo')} disabled={!undo} onClick={() => undo?.()}>
                <Undo2 size={16} />
              </Button>
              <Button icon aria-label={t('Page settings')} onClick={() => setShowSettings(true)}>
                <Settings2 size={16} />
              </Button>
              <Button disabled={cards.length >= MOST_CARDS} onClick={add}>
                <Plus size={16} />
                {t('Add card|dashboard')}
              </Button>
              <Button look="main" onClick={() => setEditing(false)}>
                {t('Done')}
              </Button>
            </>
          ) : (
            <>
              <PeriodMenu value={draft.period} onChange={period => change({ period })} />
              <Button
                aria-label={t('Edit')}
                className="max-md:w-(--control-h) max-md:px-0"
                onClick={() => setEditing(true)}
              >
                <Pencil size={16} aria-hidden="true" />
                <span className="max-md:hidden">{t('Edit')}</span>
              </Button>
            </>
          )}
        </div>
        {isEditing && !isPhone && cards.length > 0 && (
          <p className="text-small text-muted">
            {t(
              'Drag a card by its title to move it, and its corner or edge to change its size. Everything is saved at once.'
            )}
          </p>
        )}
        {error && (
          <div className="flex flex-wrap items-center gap-3">
            <Problem error={error} />
            {error instanceof RequestError && error.status === 409 ? (
              <Button small onClick={() => location.reload()}>
                {t('Reload')}
              </Button>
            ) : (
              <Button small onClick={retry}>
                {t('Try again')}
              </Button>
            )}
          </div>
        )}
        {cards.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <Message
              icon={LayoutDashboard}
              title={t('No cards yet')}
              action={<Button onClick={add}>{t('Add a card')}</Button>}
            >
              {t('A card shows one number, chart, table or note.')}
            </Message>
          </div>
        ) : isPhone ? (
          <PhoneGrid {...grid} />
        ) : isEditing ? (
          <EditGrid {...grid} onChange={next => change({ cards: next })} />
        ) : (
          <StillGrid {...grid} />
        )}
        <Dialog
          title={editing?.isNew ? t('Add a card') : t('Change card')}
          open={editing !== undefined}
          onOpenChange={open => !open && setCard(undefined)}
        >
          {editing && <CardEditor key={editing.card.id} {...editing} page={page} onDone={keep} />}
        </Dialog>
        <Dialog title={t('Page settings')} open={showSettings} onOpenChange={setShowSettings}>
          <PageSettings
            dashboard={draft}
            onDone={settings => {
              change(settings);
              setShowSettings(false);
            }}
            onDelete={() => {
              if (window.confirm(t('Delete {name}? This cannot be undone.', { name: draft.name }))) {
                remove.mutate(draft.id, { onSuccess: () => navigate('/dashboards') });
              }
            }}
          />
          <Problem error={remove.error} />
        </Dialog>
      </div>
    </ColourNames>
  );
}

function PeriodMenu({
  value,
  onChange,
}: {
  value: Dashboard['period'];
  onChange: (value: Dashboard['period']) => void;
}) {
  return (
    <ChoiceMenu
      label={t('Time')}
      align="end"
      value={value}
      options={entriesOf(PERIODS).map(([period, label]) => ({ value: period, label }))}
      onChange={onChange}
    >
      <Button aria-label={t('Time: {value}', { value: PERIODS[value] })}>
        {PERIODS[value]}
        <ChevronDown size={16} aria-hidden="true" className="text-muted" />
      </Button>
    </ChoiceMenu>
  );
}

const NEW = 'new';

/** The name of the page is also the way to the others. */
function Chooser({ current }: { current: Dashboard }) {
  const all = useDashboards().data ?? [];
  const create = useCreateDashboard();
  const navigate = useNavigate();
  const options = all.map(({ id, name }) => ({ value: id, label: id === current.id ? current.name : name }));
  const choose = (id: string) => {
    if (id !== NEW) return void navigate(`/dashboards/${id}`);
    create.mutate(emptyDashboard(t('Dashboard {count}', { count: all.length + 1 })), {
      onSuccess: made => navigate(`/dashboards/${made.id}`),
    });
  };
  return (
    <h1 className="flex max-w-full min-w-0">
      <Here>{current.name}</Here>
      <ChoiceMenu
        label={t('Custom dashboards')}
        value={current.id}
        options={[...options, { value: NEW, label: t('New dashboard'), icon: Plus }]}
        onChange={choose}
      >
        <Button look="quiet" className="-ml-2 min-w-0 shrink! px-2">
          <span className="min-w-0 truncate text-title font-bold">{current.name}</span>
          <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted" />
        </Button>
      </ChoiceMenu>
      <Problem error={create.error} />
    </h1>
  );
}
