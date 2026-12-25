import { timeOf } from '@/backup/format';

const DAILY = 7;
const WEEKLY = 4;

/** Monday of the week, as a label that groups days together. */
function weekOf(time: Date): string {
  const monday = new Date(time);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

/**
 * Picks the backups to delete. Keeps the newest from each of the last 7 days and each of the last 4 weeks
 * that have one. Days without a backup do not count, so if backups stop, the old ones stay.
 */
export function outdated(fileNames: string[]): string[] {
  const newestFirst = fileNames
    .flatMap(name => {
      const time = timeOf(name);
      return time ? [{ name, time }] : [];
    })
    .sort((a, b) => b.time.getTime() - a.time.getTime());
  const keep = new Set<string>();
  const keepNewestPer = (label: (time: Date) => string, limit: number) => {
    const seen = new Set<string>();
    for (const { name, time } of newestFirst) {
      if (seen.has(label(time)) || seen.size === limit) continue;
      seen.add(label(time));
      keep.add(name);
    }
  };
  keepNewestPer(time => time.toISOString().slice(0, 10), DAILY);
  keepNewestPer(weekOf, WEEKLY);
  return newestFirst.map(item => item.name).filter(name => !keep.has(name));
}
