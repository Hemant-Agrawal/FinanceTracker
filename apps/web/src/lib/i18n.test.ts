import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { rich, setTexts, t, translated } from '@/lib/i18n';

afterEach(() => setTexts({}));

describe('texts', () => {
  it('are in English until there is a translation', () => {
    expect(t('Save')).toBe('Save');
    expect(t('Delete {name}?', { name: 'Goa' })).toBe('Delete Goa?');
    setTexts({ 'Delete {name}?': '{name} हटाएँ?' });
    expect(t('Delete {name}?', { name: 'Goa' })).toBe('Goa हटाएँ?');
    // What people type is not looked at for places.
    expect(t('Delete {name}?', { name: '{name} $1' })).toBe('{name} $1 हटाएँ?');
  });

  it('can move a part of the page to where the language wants it', () => {
    setTexts({ 'Worth {amount} on that day': 'उस दिन की क़ीमत {amount}' });
    expect(renderToStaticMarkup(rich('Worth {amount} on that day', { amount: '₹5' }))).toBe('उस दिन की क़ीमत ₹5');
  });

  it('finds ready made messages of the server again', () => {
    setTexts({
      'Space not found.': 'स्पेस नहीं मिला।',
      '{v1} is due in {v2} days': '{v1} {v2} दिन में बकाया',
      '{v1} is due.': '{v1} बकाया',
      'Remove {v1}': '{v1} हटाएँ',
    });
    expect(translated('Space not found.')).toBe('स्पेस नहीं मिला।');
    expect(translated('Rent (Pune) is due in 3 days')).toBe('Rent (Pune) 3 दिन में बकाया');
    expect(translated('Remove $&')).toBe('$& हटाएँ');
    expect(translated('Something new')).toBe('Something new');
    setTexts({ '{category} is over budget this month': '{category} über Budget', 'Fun|category': 'Freizeit' });
    expect(translated('Fun is over budget this month')).toBe('Freizeit über Budget');
    setTexts({ 'Space not found.': 'स्पेस नहीं मिला।', '{v1} is due.': '{v1} बकाया' });
    expect(translated('Rent is due. New. Space not found.')).toBe('Rent बकाया New. स्पेस नहीं मिला।');
  });
});
