import { and, eq } from 'drizzle-orm';
import { beforeAll, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { importCas } from '@/core/cas-import';
import { undoHoldingImport } from '@/core/holding-imports';
import { listImports, previewImport, runImport, undoImport } from '@/core/imports';
import { createAccount, listTransactions } from '@/core/ledger';
import { FieldCipher } from '@/core/secrets';
import { createFamilySpace } from '@/core/spaces';
import * as files from '@/core/statement-files';
import type { Database } from '@/db/client';
import { filePassword, spaceMember, statementFile } from '@/db/schema';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

const cipher = new FieldCipher('x'.repeat(32));
const TEXT = 'Date,Narration,Amount\n05/12/2026,SWIGGY,-500\n09/12/2026,METRO,-45\n';

let db: Database;
let admin: Actor;
beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'HDFC', 1_00_000);
  const load = async (accountId = bank, text = TEXT) => {
    const { mapping } = await previewImport(db, actor, { accountId, text });
    const lines = text.trim().split('\n').length;
    const { batchId } = await runImport(db, actor, {
      accountId,
      text,
      mapping,
      fileName: 'december.csv',
      keepBalance: true,
      choices: Array.from({ length: lines - 1 }, (_, index) => ({
        line: index + 2,
        action: 'add' as const,
        target: { category: 'Travel' },
      })),
    });
    return batchId;
  };
  const keep = (link: files.StatementLink, data: string | Buffer = TEXT, name = 'december.csv') =>
    files.keepStatement(db, cipher, actor, link, { name, data: Buffer.from(data) });
  const list = (accountId?: string) => files.listStatements(db, actor, accountId);
  return { actor, spaceId, bank, load, keep, list };
}

it('keeps the file of an import, and finds it from the account, the import and each transaction', async () => {
  const { actor, bank, spaceId, load, keep, list } = await person('asha');
  const batch = await load();
  expect((await listImports(db, actor))[0]!.fileId).toBeNull();
  const { id } = await keep({ import: batch });
  const [file] = await list(bank);
  expect(file).toMatchObject({
    id,
    name: 'december.csv',
    type: 'text/csv',
    isLocked: false,
    accounts: [{ id: bank, name: 'HDFC' }],
    from: '2026-12-05',
    to: '2026-12-09',
  });
  expect(await list(await openAccount(db, actor, spaceId, 'Other'))).toEqual([]);
  expect((await listImports(db, actor))[0]!.fileId).toBe(id);
  const query = { space: 'all' as const, search: 'swiggy', type: 'all' as const, sort: 'date' as const };
  const { rows } = await listTransactions(db, actor, { ...query, direction: 'asc', page: 1, pageSize: 10 });
  expect(await files.statementOf(db, actor, rows[0]!.id)).toMatchObject({ id });
  expect((await files.readStatementFile(db, cipher, actor, id)).data.toString()).toBe(TEXT);
  // Nothing of it can be read in the database or a copy of it.
  const [row] = await db.select().from(statementFile).where(eq(statementFile.id, id));
  expect(row!.data.includes('SWIGGY')).toBe(false);
});

it('keeps a file once, however often it is sent', async () => {
  const { actor, spaceId, load, keep, list } = await person('twice');
  const other = await openAccount(db, actor, spaceId, 'ICICI');
  const [first, second] = [await load(), await load(other)];
  const { id } = await keep({ import: first });
  expect(await Promise.all([keep({ import: first }), keep({ import: second })])).toEqual([{ id }, { id }]);
  expect((await list()).map(file => file.accounts.map(item => item.name))).toEqual([['HDFC', 'ICICI']]);
  // It stays until the last import of it is undone.
  await undoImport(db, actor, first);
  expect((await list()).map(file => file.accounts.map(item => item.name))).toEqual([['ICICI']]);
  await undoImport(db, actor, second);
  expect(await list()).toEqual([]);
});

it('deletes a file without touching what came from it', async () => {
  const { actor, load, keep, list } = await person('tidy');
  const { id } = await keep({ import: await load() });
  await files.removeStatement(db, actor, id);
  expect(await list()).toEqual([]);
  expect(await listImports(db, actor)).toMatchObject([{ added: 2, fileId: null }]);
  await expect(files.removeStatement(db, actor, id)).rejects.toThrow('File not found.');
});

it('knows what a file is by its content, and whether it has a password', async () => {
  const { bank, keep, list } = await person('kinds');
  await keep({ account: bank }, '%PDF-1.7 trailer << /Encrypt 5 0 R >>', 'a.csv');
  await keep({ account: bank }, 'junk %PDF-1.4 plain', 'b.pdf');
  await keep({ account: bank }, Buffer.from('504b030400', 'hex'), 'c.xlsx');
  await keep({ account: bank }, Buffer.from('fffe41000d00', 'hex'), '../d\u0000.txt');
  expect((await list()).map(file => [file.name, file.type.split(/[./]/).at(-1), file.isLocked]).reverse()).toEqual([
    ['a.csv', 'pdf', true],
    ['b.pdf', 'pdf', false],
    ['c.xlsx', 'sheet', false],
    ['.. d .txt', 'csv', false],
  ]);
  await expect(keep({ account: bank }, Buffer.from([1, 0, 2, 0]))).rejects.toThrow(/Choose a CSV/);
  await expect(keep({ account: bank }, '')).rejects.toThrow(/empty/);
});

it('is only for whoever sent it, also in a family', async () => {
  const [asha, ravi] = [await person('sender'), await person('partner')];
  const { id: spaceId } = await createFamilySpace(db, asha.actor, 'Home');
  await db.insert(spaceMember).values({ spaceId, userId: ravi.actor.userId, role: 'editor' });
  const joint = await openAccount(db, asha.actor, spaceId, 'Joint');
  const batch = await asha.load(joint);
  await expect(ravi.keep({ import: batch })).rejects.toThrow('Import not found.');
  const { id } = await asha.keep({ import: batch });
  expect(await ravi.list(joint)).toEqual([]);
  expect((await listImports(db, ravi.actor)).find(item => item.id === batch)).toMatchObject({ added: 2, fileId: null });
  await expect(files.readStatementFile(db, cipher, ravi.actor, id)).rejects.toThrow('File not found.');
  await expect(files.removeStatement(db, ravi.actor, id)).rejects.toThrow('File not found.');
  // Undoing the import is allowed to him. Deleting her file is not.
  await undoImport(db, ravi.actor, batch);
  expect(await asha.list()).toMatchObject([{ id, accounts: [] }]);
  // After leaving, the names of accounts there are no longer hers to see.
  const { id: again } = await asha.keep({ account: joint }, 'a,b\n', 'other.csv');
  await db.delete(spaceMember).where(and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.userId, asha.actor.userId)));
  expect((await asha.list()).find(file => file.id === again)).toMatchObject({ accounts: [] });
});

it('keeps a CAS with the holdings that came from it', async () => {
  const { actor, spaceId, keep, list } = await person('funds');
  const accountId = await createAccount(db, actor, {
    spaceId,
    name: 'Funds',
    kind: 'investment',
    holder: null,
    openingBalance: 0,
    date: '2026-04-01',
  });
  const rows = [
    '01-Apr-2026 To 30-Apr-2026',
    'Folio No: 1234567 / 89',
    'P123-Example Flexi Cap Fund - Direct Plan - Growth - ISIN: INF000A01AA1 (Advisor: DIRECT)',
    'Opening Unit Balance: 0.000',
    '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000',
    'Closing Unit Balance: 100.000 NAV on 30-Apr-2026: INR 11.0000 Valuation on 30-Apr-2026: INR 1,100.00',
  ];
  const { id: batch } = await importCas(db, actor, 'x'.repeat(32), { accountId, rows, indexes: [0] });
  const { id } = await keep({ holdings: batch }, '%PDF-1.7 /Encrypt', 'cas.pdf');
  expect(await list(accountId)).toMatchObject([{ id, isLocked: true, from: null, to: '2026-04-30' }]);
  await undoHoldingImport(db, actor, batch);
  expect(await list()).toEqual([]);
});

it('saves passwords and hints encrypted, one for each name', async () => {
  const { actor } = await person('secrets');
  const other = await person('curious');
  const save = (label: string, password: string | null, hint: string | null = null) =>
    files.savePassword(db, cipher, actor, { label, password, hint });
  const { id } = await save('HDFC card', 'ASHA0101', 'Name and birthday');
  await save('CAS', null, 'My PAN in capitals');
  // A new password replaces the old one and keeps the hint.
  expect(await save('hdfc CARD', 'ASHA0202')).toEqual({ id });
  await expect(save('Empty', '')).rejects.toThrow(/password, or a hint/);
  expect(await files.listPasswords(db, cipher, actor)).toEqual([
    { id: expect.any(String), label: 'CAS', hint: 'My PAN in capitals', hasPassword: false },
    { id, label: 'hdfc CARD', hint: 'Name and birthday', hasPassword: true },
  ]);
  expect(await files.openPasswords(db, cipher, actor)).toEqual([{ id, password: 'ASHA0202' }]);
  expect(JSON.stringify(await db.select().from(filePassword))).not.toMatch(/ASHA|birthday|PAN/);
  expect(await files.listPasswords(db, cipher, other.actor)).toEqual([]);
  await expect(files.removePassword(db, other.actor, id)).rejects.toThrow('Password not found.');
  await files.removePassword(db, actor, id);
  expect(await files.openPasswords(db, cipher, actor)).toEqual([]);
});

it('is not for assistants or other programs', async () => {
  const { actor, bank } = await person('robot');
  const ai: Actor = { ...actor, via: 'ai' };
  const data = Buffer.from(TEXT);
  await expect(files.listStatements(db, ai)).rejects.toThrow(/assistant/);
  await expect(files.keepStatement(db, cipher, ai, { account: bank }, { name: 'x', data })).rejects.toThrow(/assistant/);
  await expect(files.openPasswords(db, cipher, ai)).rejects.toThrow(/assistant/);
});
