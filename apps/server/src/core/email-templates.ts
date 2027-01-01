import type { EmailTemplate, EmailTemplateKey } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { INVITE_DAYS, RESET_HOURS } from '@/core/access';
import { audit, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import type { Database, Queryable } from '@/db/client';
import { serverSetting } from '@/db/schema';

// The words of the emails that people get most. An admin can write their own, also in another language. Warnings about
// security and backups are not among them, because nobody should be able to make those say less.

interface Words {
  subject: string;
  text: string;
}
interface Default extends Words {
  /** What can stand in the text as {name}, with a made-up value for the preview. */
  samples: Record<string, string>;
  /** Without these, the email would be useless. */
  needs: string[];
}

const DEFAULTS: Record<EmailTemplateKey, Default> = {
  invite: {
    samples: {
      name: 'Asha',
      place: 'Home in RicheButler',
      link: 'https://money.example.com/join#example',
      days: String(INVITE_DAYS),
    },
    needs: ['link'],
    subject: '{name} invited you to {place}',
    text: '{name} invited you to {place}, a money manager on their own server.\n\nJoin here:\n{link}\n\nThe link works once, for {days} days. If you do not know who this is from, ignore this email.\n',
  },
  reset: {
    samples: {
      reason: 'Someone asked for a new password for your RicheButler login.',
      link: 'https://money.example.com/reset#example',
      hours: String(RESET_HOURS),
    },
    needs: ['link'],
    subject: 'Choose a new RicheButler password',
    text: '{reason}\n\nChoose a new password here:\n{link}\n\nThe link works once, for {hours} hours. If you did not expect this, ignore this email. Your password stays the same.\n',
  },
  reminder: {
    samples: {
      title: '2 payments need you',
      list: '- Rent is due tomorrow, ₹25,000\n- Electricity is due in 3 days, ₹1,840',
      link: 'https://money.example.com/bills',
      settings: 'https://money.example.com/settings',
    },
    needs: ['list'],
    subject: '{title}',
    text: '{list}\n\nMark them as paid: {link}\nChange or stop these emails: {settings}\n',
  },
};
const KEYS = Object.keys(DEFAULTS) as EmailTemplateKey[];
export const isTemplate = (key: string): key is EmailTemplateKey => Object.hasOwn(DEFAULTS, key);

const SETTING = 'email_templates';
type Stored = Partial<Record<EmailTemplateKey, Words>>;

async function stored(db: Queryable): Promise<Stored> {
  const [found] = await db.select().from(serverSetting).where(eq(serverSetting.key, SETTING));
  return (found?.value as Stored | undefined) ?? {};
}

const PLACE = /\{(\w+)\}/g;

/** Fills in one email. All at once, so a name that looks like a place stays a name. */
export async function writeEmail(
  db: Queryable,
  key: EmailTemplateKey,
  values: Record<string, string | number>
): Promise<Words> {
  const { subject, text } = (await stored(db))[key] ?? DEFAULTS[key];
  const fill = (words: string) => words.replace(PLACE, (whole, name: string) => String(values[name] ?? whole));
  return { subject: fill(subject).replace(/\s+/g, ' ').trim(), text: fill(text) };
}

export async function listTemplates(db: Queryable, actor: Actor): Promise<EmailTemplate[]> {
  await requireAdmin(db, actor);
  const own = await stored(db);
  return KEYS.map(key => {
    const { samples, subject, text } = DEFAULTS[key];
    return { key, samples, isChanged: key in own, ...(own[key] ?? { subject, text }) };
  });
}

/** Saves the words of one email. Without any, the first ones come back. */
export async function setTemplate(
  db: Database,
  actor: Actor,
  key: EmailTemplateKey,
  words: Words | null
): Promise<void> {
  await requireAdmin(db, actor);
  const { samples, needs, ...first } = DEFAULTS[key];
  if (words) {
    const used = [...`${words.subject}\n${words.text}`.matchAll(PLACE)].map(match => match[1]!);
    const unknown = used.find(name => !Object.hasOwn(samples, name));
    if (unknown)
      throw new CoreError('invalid', `There is no place named ${unknown} in this email. Check how it is written.`);
    // In the text itself, because many programs do not make a link in a subject work.
    const missing = needs.find(name => !words.text.includes(`{${name}}`));
    if (missing) throw new CoreError('invalid', `The text needs the place ${missing}, in curly brackets.`);
  }
  const isFirst = !words || (words.subject === first.subject && words.text.trim() === first.text.trim());
  await db.transaction(async tx => {
    // Held until the end, so two admins cannot undo each other's texts.
    await tx.insert(serverSetting).values({ key: SETTING, value: {} }).onConflictDoNothing();
    const [row] = await tx.select().from(serverSetting).where(eq(serverSetting.key, SETTING)).for('update');
    const value: Stored = { ...(row!.value as Stored) };
    if (isFirst) delete value[key];
    else value[key] = { subject: words.subject, text: words.text };
    await tx.update(serverSetting).set({ value, updatedAt: new Date() }).where(eq(serverSetting.key, SETTING));
    await audit(tx, actor, { action: 'email.template', detail: { which: key } });
  });
}
