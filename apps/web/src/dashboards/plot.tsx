import type { CardData, DashboardCard } from '@richebutler/contract';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { init, use as register, type EChartsType } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { useEffect, useRef } from 'react';
import { useColours } from '@/dashboards/colours';
import { labelOf, seriesOf } from '@/dashboards/words';
import { useNumbers } from '@/dashboards/numbers';
import { usePreferences } from '@/lib/preferences';
import { t } from '@/lib/i18n';

register([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, SVGRenderer]);

/** Names come from banks and shops, so they never go into the page as HTML. */
const escaped = (text: string) => text.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);

/** Columns, lines, areas and rings. Loaded only when a dashboard has one. */
export default function Plot({ card, data, title }: { card: DashboardCard; data: CardData; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType>(undefined);
  const { theme } = usePreferences();
  const { full, axis } = useNumbers(data.unit);
  const colourOf = useColours(card.look === 'donut' ? data.labels : data.series.map(series => series.name ?? title));

  useEffect(() => {
    const created = init(box.current, null, { renderer: 'svg' });
    chart.current = created;
    const observer = new ResizeObserver(() => created.resize());
    observer.observe(box.current!);
    return () => {
      observer.disconnect();
      created.dispose();
    };
  }, []);

  useEffect(() => {
    // The theme is put on the page by an effect of its own, so the colours are read after it.
    const frame = requestAnimationFrame(() => {
      const styles = getComputedStyle(document.documentElement);
      const colour = (name: string) => styles.getPropertyValue(name).trim();
      const names = data.series.map(series => series.name ?? title);
      const fill = (name: string) => colour(colourOf(name));
      const text = { color: colour('--muted'), fontFamily: 'inherit', fontSize: 12 };
      const line = (name: string, value: number, dot: string) =>
        `<div style="display:flex;gap:16px;justify-content:space-between"><span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${dot}"></span>${escaped(name)}</span><b>${full(value)}</b></div>`;
      const tooltip = {
        backgroundColor: colour('--surface'),
        borderColor: colour('--line'),
        textStyle: { color: colour('--ink'), fontFamily: 'inherit', fontSize: 13 },
        confine: true,
        transitionDuration: 0,
      };
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const base = { animation: !calm, animationDuration: 200, animationDurationUpdate: 200 };

      if (card.look === 'donut') {
        const parts = data.labels
          .map((name, index) => ({ name, value: data.series[0]?.values[index] ?? 0 }))
          .filter(part => part.value > 0);
        const whole = parts.reduce((sum, part) => sum + part.value, 0);
        chart.current?.setOption(
          {
            ...base,
            tooltip: {
              ...tooltip,
              trigger: 'item',
              formatter: ({ name, value }: { name: string; value: number }) =>
                `${line(labelOf(card, name), value, fill(name))}${Math.round((value / whole) * 100)}%`,
            },
            series: [
              {
                type: 'pie',
                radius: ['62%', '94%'],
                label: { show: false },
                emphasis: { scale: false },
                itemStyle: { borderColor: colour('--surface'), borderWidth: 2 },
                data: parts.map(part => ({ ...part, itemStyle: { color: fill(part.name) } })),
              },
            ],
          },
          true
        );
        return;
      }

      const isColumns = card.look === 'columns';
      const isStacked = card.split !== null && card.look !== 'line';
      chart.current?.setOption(
        {
          ...base,
          grid: { left: 4, right: 12, top: 10, bottom: 2, containLabel: true },
          tooltip: {
            ...tooltip,
            trigger: 'axis',
            axisPointer: isColumns
              ? { type: 'shadow', shadowStyle: { color: colour('--hover'), opacity: 0.5 } }
              : { type: 'line', lineStyle: { color: colour('--field-line'), type: 'solid' } },
            formatter: (points: { dataIndex: number; seriesIndex: number; value: number }[]) => {
              const label = escaped(labelOf(card, data.labels[points[0]!.dataIndex]!));
              const rows = points
                .filter(point => point.value !== 0 || points.length === 1)
                .map(point =>
                  line(seriesOf(card, names[point.seriesIndex]!), point.value, fill(names[point.seriesIndex]!))
                );
              return `<div style="margin-bottom:4px">${label}</div>${rows.join('') || full(0)}`;
            },
          },
          xAxis: {
            type: 'category',
            data: data.labels.map(label => labelOf(card, label, true)),
            boundaryGap: isColumns,
            axisTick: { show: false },
            axisLine: { lineStyle: { color: colour('--field-line') } },
            axisLabel: { ...text, hideOverlap: true, overflow: 'truncate', width: 90 },
          },
          yAxis: {
            type: 'value',
            splitNumber: 3,
            // What something is worth hardly moves against zero, so a line about it may start higher.
            scale: card.source === 'net_worth' && !isColumns,
            splitLine: { lineStyle: { color: colour('--line'), type: 'solid' } },
            axisLabel: { ...text, formatter: axis },
          },
          series: data.series.map((series, index) => {
            const own = fill(names[index]!);
            const shared = { name: names[index], data: series.values, itemStyle: { color: own } };
            if (isColumns) {
              return {
                ...shared,
                type: 'bar',
                barMaxWidth: 24,
                stack: isStacked ? 'all' : undefined,
                itemStyle: {
                  color: own,
                  borderRadius: isStacked ? 0 : [4, 4, 0, 0],
                  // Keeps parts that lie on each other apart.
                  ...(isStacked && { borderColor: colour('--surface'), borderWidth: 1 }),
                },
              };
            }
            return {
              ...shared,
              type: 'line',
              stack: isStacked ? 'all' : undefined,
              showSymbol: data.labels.length === 1,
              symbol: 'circle',
              symbolSize: 8,
              lineStyle: { width: 2, color: own },
              ...(card.look === 'area' && { areaStyle: { color: own, opacity: isStacked ? 0.25 : 0.1 } }),
            };
          }),
        },
        true
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [card, data, title, theme, full, axis, colourOf]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={t('{title}, as a chart. The same numbers are in the table view.', { title })}
      className="size-full min-h-0"
    />
  );
}
