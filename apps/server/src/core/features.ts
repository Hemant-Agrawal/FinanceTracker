import type { Feature, FeatureKey } from '@richebutler/contract';
import { audit, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import type { Database, Queryable } from '@/db/client';
import { featureFlag } from '@/db/schema';

interface Definition {
  label: string;
  description: string;
  on: boolean;
  built: boolean;
}

/**
 * Every switch in the app. Everything starts on, except parts that are unfinished. A flag decides what is shown, never who may see
 * which data: that is always the job of the role checks in spaces.ts.
 */
const FEATURES: Record<FeatureKey, Definition> = {
  family_spaces: {
    label: 'New family spaces',
    description: 'People can create spaces to share. Spaces that already exist keep working when this is off.',
    on: true,
    built: true,
  },
  ai: {
    label: 'AI assistants',
    description:
      'People can connect an assistant such as Claude to their own spaces. Turning this off cuts off all of them.',
    on: true,
    built: true,
  },
  bills: {
    label: 'Bills and SIPs',
    description: 'Repeating payments and their reminders. No reminders are sent while this is off.',
    on: true,
    built: true,
  },
  investments: {
    label: 'Investments',
    description: 'Mutual funds from a CAS, stocks from trade files, and deposits, provident funds and gold by hand.',
    on: true,
    built: true,
  },
  fund_prices: {
    label: 'Daily price updates',
    description:
      'Downloads the public price list from amfiindia.com once a day and keeps only the prices of funds people here hold. AMFI allows its site for personal, non-commercial use, so check that this fits you. When off, prices come from your statements.',
    on: true,
    built: true,
  },
  splitting: {
    label: 'Splitting',
    description: 'Shared expenses with friends or family, and who owes whom.',
    on: true,
    built: true,
  },
  budgets: {
    label: 'Budgets',
    description: 'What people want to spend at most each month, alone or as a family.',
    on: true,
    built: true,
  },
  vault: {
    label: 'Cards and bank details',
    description: 'Encrypted card and account details that people can share, with a record of every look.',
    on: true,
    built: true,
  },
  goals: { label: 'Goals', description: 'Saving towards something, alone or together.', on: true, built: true },
  reports: {
    label: 'Reports',
    description: 'What was spent and received by category, month and shop.',
    on: true,
    built: true,
  },
  messages: {
    label: 'Bank messages',
    description:
      'People can let their phone pass on text messages of their bank. The server reads the amount and shop out of them, without any outside service, and does not keep the text.',
    on: true,
    built: true,
  },
  gmail: {
    label: 'Bank mail from Gmail',
    description:
      'People can connect their own Gmail. The server then asks Google every 15 minutes for mail of banks and for investment statements, and may only read. It keeps the payments, not the mail. Nothing is asked for people who did not connect.',
    on: true,
    built: true,
  },
  rewards: {
    label: 'Card rewards',
    description: 'Cashback and points of credit cards, worked out from rates that people enter themselves.',
    on: true,
    built: true,
  },
  handover: {
    label: 'Family handover',
    description:
      'People write down what their family needs to know, and whom they trust with it. Those can ask to read it, and get in when no answer comes for the chosen time.',
    on: true,
    built: true,
  },
  brokers: {
    label: 'Broker connections',
    description:
      'People can read their own shares from Zerodha, Upstox, Groww or INDmoney. The server asks the broker only when they tap Update, and never trades.',
    on: true,
    built: true,
  },
  checks: {
    label: 'Bank check',
    description: 'Looks for fees, double payments, dearer subscriptions and missing interest in what is written down.',
    on: true,
    built: true,
  },
  api: {
    label: 'Access for other programs',
    description:
      'People can make keys, so that their own scripts and tools can read or write down transactions. Turning it off stops every key.',
    on: true,
    built: true,
  },
  update_check: {
    label: 'Update notice',
    description:
      'Asks github.com once a day which versions of this app came out, and tells admins when there is a newer one. Nothing about this server or its people is sent.',
    on: true,
    built: true,
  },
  exchange_rates: {
    label: 'Daily exchange rates',
    description:
      'Downloads the public reference rates of the European Central Bank once a day, for accounts in other currencies. Nothing about people here is sent. When off, or for currencies it does not list such as the dirham, people type the rate themselves.',
    on: true,
    built: true,
  },
};

export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];
export const isFeature = (key: string): key is FeatureKey => (FEATURE_KEYS as string[]).includes(key);

/** What the settings of this server decide. It wins over what an admin chose in the app, which is kept for later. */
const fixed = new Map<FeatureKey, boolean>();

/** Called once at the start. */
export function fixFeatures(features: Partial<Record<FeatureKey, boolean>>): void {
  fixed.clear();
  for (const key of FEATURE_KEYS) if (features[key] !== undefined) fixed.set(key, features[key]);
}

export async function readFeatures(db: Queryable): Promise<Record<FeatureKey, boolean>> {
  const changed = new Map((await db.select().from(featureFlag)).map(row => [row.key, row.enabled]));
  return Object.fromEntries(
    FEATURE_KEYS.map(key => [key, fixed.get(key) ?? changed.get(key) ?? FEATURES[key].on])
  ) as Record<FeatureKey, boolean>;
}

export async function requireFeature(db: Queryable, key: FeatureKey): Promise<void> {
  if (!(await readFeatures(db))[key])
    throw new CoreError('forbidden', `${FEATURES[key].label} are turned off on this server.`);
}

export async function listFeatures(db: Queryable, actor: Actor): Promise<Feature[]> {
  await requireAdmin(db, actor);
  const enabled = await readFeatures(db);
  return FEATURE_KEYS.map(key => {
    const { label, description, built } = FEATURES[key];
    return { key, label, description, built, enabled: enabled[key], isFixed: fixed.has(key) };
  });
}

export async function setFeature(db: Database, actor: Actor, key: FeatureKey, enabled: boolean): Promise<void> {
  await db.transaction(async tx => {
    await requireAdmin(tx, actor);
    if (fixed.has(key)) throw new CoreError('conflict', 'The settings of this server decide this. Change it there.');
    await tx
      .insert(featureFlag)
      .values({ key, enabled })
      .onConflictDoUpdate({ target: featureFlag.key, set: { enabled, updatedAt: new Date() } });
    await audit(tx, actor, { action: 'feature.change', subjectId: key, detail: { enabled: String(enabled) } });
  });
}
