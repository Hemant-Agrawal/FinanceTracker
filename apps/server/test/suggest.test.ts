import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { addCategory, changeCategory, listAllCategories } from '@/core/categories';
import { suggestCategory } from '@/core/imports';
import { addEntry } from '@/core/ledger';
import { knownCategory, namedCategory } from '@/core/payee';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;
beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

describe('categories for shop names', () => {
  it('knows many shops, and words that say what they sell', () => {
    const names: [string, string][] = [
      ['UPI-HALDIRAMS-1234@ybl', 'Eating out'],
      ['New Ganesh Bakery', 'Eating out'],
      ['Fresh To Home', 'Groceries'],
      ['Goibibo', 'Travel'],
      ['Indraprastha Gas CNG', 'Fuel'],
      ['Sri Rama Medicals and General Stores', 'Health'],
      ['Youtube Premium', 'Fun'],
      ['Mahanagar Gas', 'Bills'],
      ['Kalyan Jewellers', 'Shopping'],
      ['Shree Electricals and Hardware', 'Home'],
    ];
    expect(names.map(([name]) => [name, knownCategory(name, false)])).toEqual(names);
  });

  it('says nothing about people, companies and words inside other words', () => {
    for (const name of [
      'Ravi Kumar',
      'Asha Enterprises',
      'Venkatesh',
      'Parentheses Ltd',
      'Policeman',
      'Gasper D',
      'Colanut',
    ]) {
      expect(knownCategory(name, false)).toBeNull();
    }
  });

  it('finds someone’s own category by its name', () => {
    const own = ['Pets', 'School fees', 'Kids and school bus', 'My things'];
    expect(namedCategory('Happy Tails Pet Shop', own)).toBe('Pets');
    expect(namedCategory('Little Stars School', own)).toBe('School fees');
    expect(namedCategory('Carpet World', own)).toBeNull();
    expect(namedCategory('And My Other Shop', own)).toBeNull();
  });
});

describe('suggesting while someone types', () => {
  it('prefers what the person did before, follows renamed categories, and keeps quiet when unsure', async () => {
    const actor = await createMember(db, admin, 'typer');
    const spaceId = await privateSpace(db, actor);
    const accountId = await openAccount(db, actor, spaceId, 'HDFC', 1000_00);
    const ask = (text: string, kind: 'expense' | 'income' = 'expense') =>
      suggestCategory(db, actor, spaceId, { text, kind });
    expect(await ask('Swiggy')).toBe('Eating out');
    expect(await ask('Ravi Kumar')).toBeNull();
    expect(await ask('Salary November', 'income')).toBe('Salary');
    expect(await ask('Happy Tails Pet Shop')).toBeNull();
    await addCategory(db, actor, spaceId, { kind: 'expense', name: 'Pets' });
    expect(await ask('Happy Tails Pet Shop')).toBe('Pets');

    const all = await listAllCategories(db, actor, spaceId);
    const eating = all.find(item => item.name === 'Eating out')!;
    await changeCategory(db, actor, spaceId, eating.id, { name: 'Restaurants' });
    expect(await ask('Swiggy')).toBe('Restaurants');
    await changeCategory(db, actor, spaceId, eating.id, { hidden: true });
    expect(await ask('Swiggy')).toBeNull();

    const entry = { type: 'expense', date: '2026-12-05', amount: 10_00, accountId } as const;
    await addEntry(db, actor, { ...entry, description: 'Ravi Kumar', category: 'Home' });
    expect(await ask('ravi kumar')).toBe('Home');
  });

  it('is only for people in the space', async () => {
    const [owner, other] = [await createMember(db, admin, 'owner'), await createMember(db, admin, 'other')];
    const spaceId = await privateSpace(db, owner);
    const input = { text: 'Swiggy', kind: 'expense' } as const;
    await expect(suggestCategory(db, other, spaceId, input)).rejects.toThrow('Space not found');
    await expect(suggestCategory(db, { ...owner, via: 'ai' }, spaceId, input)).rejects.toThrow('assistant');
  });
});
