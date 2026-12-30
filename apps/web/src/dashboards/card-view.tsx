import type { CardData, DashboardCard, DashboardPeriod, SpaceFilter } from '@richebutler/contract';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useCardData } from '@/data/api';
import { useSpaceParam } from '@/data/space';
import { useColours } from '@/dashboards/colours';
import { useNumbers } from '@/dashboards/numbers';
import { isTime, labelOf, seriesOf, titleOf } from '@/dashboards/words';
import { formatDay, formatFullDay } from '@/lib/date';
import { Problem } from '@/ui/field';
import { rich, t } from '@/lib/i18n';

const Plot = lazy(() => import('@/dashboards/plot'));

export interface PageOf {
  period: DashboardPeriod;
  space: SpaceFilter;
}

interface CardViewProps {
  card: DashboardCard;
  page: PageOf;
  /** Buttons on the right of the title. */
  actions?: ReactNode;
  /** Links would be in the way of dragging. */
  isStill?: boolean;
}

/** One card, as large as the box it is put in. */
export function CardView({ card, page, actions, isStill }: CardViewProps) {
  const title = titleOf(card);
  const { data, error, isPlaceholderData } = useCardData(card, page);
  const [asTable, setAsTable] = useState(false);
  const canSwitch = card.source !== 'text' && card.look !== 'table' && card.look !== 'number';
  return (
    <section
      aria-label={title}
      className="flex size-full min-h-0 flex-col overflow-hidden rounded-card border border-line bg-surface"
    >
      <div className="card-handle flex min-h-10 shrink-0 items-center justify-between gap-2 pt-1 pr-1.5 pl-4">
        <h2 className="truncate font-semibold">{title}</h2>
        <div className="flex shrink-0 items-center">
          {canSwitch && !isStill && data && data.labels.length > 0 && (
            <button
              className="h-(--control-h-small) rounded-control px-2 text-small text-muted hover:bg-hover hover:text-ink"
              onClick={() => setAsTable(!asTable)}
            >
              {asTable ? t('Chart') : t('Table')}
              <span className="sr-only"> {rich('of {title}', { title })}</span>
            </button>
          )}
          {actions}
        </div>
      </div>
      <div className={`flex min-h-0 flex-1 flex-col px-4 pb-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
        {card.source === 'text' ? (
          <p className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap">{card.text || t('Nothing written yet.')}</p>
        ) : error ? (
          <Problem error={error} />
        ) : data ? (
          <Content
            card={asTable ? { ...card, look: 'table' } : card}
            data={data}
            title={title}
            page={page}
            isStill={isStill}
          />
        ) : (
          <div aria-busy="true" aria-label={t('Loading')} className="skeleton min-h-0 flex-1 rounded-control" />
        )}
      </div>
    </section>
  );
}

interface ContentProps extends CardViewProps {
  data: CardData;
  title: string;
}

function Content(props: ContentProps) {
  const { card, data, title } = props;
  if (card.look === 'number') return <BigNumber {...props} />;
  const isEmpty = data.series.every(series => series.values.every(value => value === 0));
  if (isEmpty) return <p className="text-muted">{t('Nothing here for this time.')}</p>;
  if (card.look === 'table') return <Table {...props} />;
  if (card.look === 'bars') return <Bars {...props} />;
  const names = card.look === 'donut' ? data.labels : data.series.flatMap(series => series.name ?? []);
  const plot = (
    <div className="relative min-h-0 min-w-0 flex-1">
      <div className="absolute inset-0">
        <Suspense fallback={<div className="skeleton size-full rounded-control" />}>
          <Plot card={card} data={data} title={title} />
        </Suspense>
      </div>
    </div>
  );
  if (card.look === 'donut') {
    return (
      <div className="flex min-h-0 flex-1 gap-4">
        {plot}
        <Legend card={card} names={names} data={data} withNumbers />
      </div>
    );
  }
  return (
    <>
      {card.compare && <Compared data={data} />}
      {plot}
      {names.length > 1 && <Legend card={card} names={names} data={data} />}
    </>
  );
}

interface LegendProps {
  card: DashboardCard;
  names: string[];
  data: CardData;
  withNumbers?: boolean;
}

function Legend({ card, names, data, withNumbers }: LegendProps) {
  const { full } = useNumbers(data.unit);
  const colourOf = useColours(names);
  return (
    <ul
      className={
        withNumbers
          ? 'flex min-h-0 max-w-1/2 flex-col gap-1 self-center overflow-y-auto text-small'
          : 'flex max-h-10 shrink-0 flex-wrap gap-x-4 overflow-y-auto pt-1 text-small text-muted'
      }
    >
      {names.map((name, index) => (
        <li key={name} className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-[3px]"
            style={{ background: `var(${colourOf(name)})` }}
          />
          <span className="truncate">{withNumbers ? labelOf(card, name) : seriesOf(card, name)}</span>
          {withNumbers && <b className="ml-auto pl-2 whitespace-nowrap">{full(data.series[0]?.values[index] ?? 0)}</b>}
        </li>
      ))}
    </ul>
  );
}

function rangeText({ from, to }: { from: string; to: string }): string {
  if (from === to) return formatFullDay(from);
  return from.slice(0, 4) === to.slice(0, 4)
    ? t('{from} to {to}', { from: formatDay(from), to: formatDay(to) })
    : t('{from} to {to}', { from: formatFullDay(from), to: formatFullDay(to) });
}

function Compared({ data }: { data: CardData }) {
  const { full } = useNumbers(data.unit);
  if (!data.before) return null;
  const difference = data.total - data.before.total;
  const when = rangeText(data.before);
  return (
    <p className="text-small text-muted">
      {difference === 0
        ? t('The same as {when}', { when })
        : t('{abs} {word} than {when}', {
            abs: full(Math.abs(difference)),
            word: difference > 0 ? t('more') : t('less'),
            when,
          })}
    </p>
  );
}

function BigNumber({ card, data }: ContentProps) {
  const { full } = useNumbers(data.unit);
  const text = full(data.total);
  return (
    <div className="@container flex min-h-0 flex-1 flex-col justify-center gap-1">
      {/* Shrinks with the card and with the length of the number, so it is never cut off. */}
      <p
        className="leading-tight font-semibold whitespace-nowrap"
        style={{ fontSize: `clamp(16px, ${Math.floor(165 / Math.max(5, text.length))}cqw, 40px)` }}
      >
        {text}
      </p>
      {card.compare ? <Compared data={data} /> : <p className="truncate text-small text-muted">{rangeText(data)}</p>}
    </div>
  );
}

/** The transactions behind a row, when the filters of that page can say which those are. */
function linkFor({ card, data }: ContentProps, inSpace: Record<string, string>, label: string): string | null {
  const isListed = label !== 'Other' && ['category', 'payee', 'tag'].includes(card.group);
  const isFiltered =
    card.accounts.length > 0 ||
    card.search ||
    (card.group !== 'category' && card.categories.length > 0) ||
    (card.group !== 'tag' && card.tags.length > 0);
  if (!isListed || isFiltered || card.measure === 'kept') return null;
  return `/transactions?${new URLSearchParams({
    ...inSpace,
    type: card.measure === 'received' ? 'income' : 'expense',
    ...(card.group === 'payee' ? { q: label } : { [card.group]: label }),
    from: data.from,
    to: data.to,
  })}`;
}

function Bars(props: ContentProps) {
  const inSpace = useSpaceParam()(props.page.space);
  const { card, data, isStill } = props;
  const { full } = useNumbers(data.unit);
  const sums = data.labels.map((_, index) => data.series.reduce((sum, series) => sum + series.values[index]!, 0));
  const highest = Math.max(1, ...sums.map(Math.abs));
  const names = data.series.map(series => series.name ?? '');
  const colourOf = useColours(names);
  return (
    <>
      {card.compare && <Compared data={data} />}
      <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
        {data.labels.map((label, index) => {
          const link = !isStill ? linkFor(props, inSpace, label) : null;
          const row = (
            <>
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate">{labelOf(card, label)}</span>
                <span className="shrink-0 font-semibold">{full(sums[index]!)}</span>
              </span>
              <span aria-hidden="true" className="mt-1 flex h-2 gap-0.5 overflow-hidden rounded-r-[4px]">
                {data.series.map((series, place) => {
                  const value = Math.abs(series.values[index]!);
                  if (value === 0) return null;
                  return (
                    <span
                      key={names[place]}
                      className="h-full min-w-0.5"
                      style={{
                        width: `${(value / highest) * 100}%`,
                        background: `var(${colourOf(names[place]!)})`,
                      }}
                    />
                  );
                })}
              </span>
            </>
          );
          return (
            <li key={label}>
              {link ? (
                <Link
                  to={link}
                  className="block rounded-control px-2 py-1.5 hover:bg-hover focus-visible:-outline-offset-2"
                >
                  {row}
                </Link>
              ) : (
                <span className="block px-2 py-1.5">{row}</span>
              )}
            </li>
          );
        })}
      </ul>
      {names.length > 1 && <Legend card={card} names={names} data={data} />}
    </>
  );
}

function Table({ card, data, title }: ContentProps) {
  const { full } = useNumbers(data.unit);
  const hasNames = data.series.length > 1 || data.series[0]?.name;
  // Rows of time read best with the newest first.
  const rows = data.labels.map((label, index) => ({ label, index }));
  if (card.source === 'net_worth' || (isTime(card.group) && card.group !== 'weekday')) rows.reverse();
  const canAdd = card.measure !== 'average' && card.source === 'entries';
  return (
    <div
      className="-mx-1 min-h-0 flex-1 overflow-auto"
      tabIndex={0}
      role="region"
      aria-label={t('{title}, table', { title })}
    >
      <table className="w-full text-small">
        <thead className="sticky top-0 bg-surface text-muted">
          <tr>
            <th scope="col" className="px-1 py-1 text-left font-medium">
              <span className="sr-only">{t('Name')}</span>
            </th>
            {data.series.map(series => (
              <th key={series.name ?? ''} scope="col" className="px-1 py-1 text-right font-medium whitespace-nowrap">
                {series.name ? seriesOf(card, series.name) : <span className="sr-only">{t('Amount')}</span>}
              </th>
            ))}
            {hasNames && canAdd && (
              <th scope="col" className="px-1 py-1 text-right font-medium">
                {t('Total')}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ label, index }) => (
            <tr key={label}>
              <th scope="row" className="max-w-40 truncate px-1 py-1.5 text-left font-medium">
                {labelOf(card, label)}
              </th>
              {data.series.map(series => (
                <td key={series.name ?? ''} className="px-1 py-1.5 text-right whitespace-nowrap">
                  {full(series.values[index]!)}
                </td>
              ))}
              {hasNames && canAdd && (
                <td className="px-1 py-1.5 text-right font-semibold whitespace-nowrap">
                  {full(data.series.reduce((sum, series) => sum + series.values[index]!, 0))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
