import { Camera, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  useCurrencies,
  useCurrentUser,
  usePictures,
  useRemovePicture,
  useSaveProfile,
  useSetPicture,
} from '@/data/api';
import { listCountries } from '@/lib/countries';
import { changeCountry, changeLanguage, language, t } from '@/lib/i18n';
import { currencyName } from '@/lib/money';
import { usePreferences } from '@/lib/preferences';
import { LANGUAGE_OPTIONS, THEMES } from '@/layout/look-menus';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { TextChips } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Columns } from '@/ui/page';
import { Section } from '@/ui/section';

/** Who someone is to the others here, and how the app looks and speaks to them. */
export function ProfilePage() {
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Profile')}</h1>
      <Columns>
        <PersonSection />
        <LookSection />
      </Columns>
    </div>
  );
}

function PersonSection() {
  const me = useCurrentUser();
  const save = useSaveProfile();
  const currencies = useCurrencies();
  const [name, setName] = useState(me.name);
  const [country, setCountry] = useState(me.country ?? '');
  const [currency, setCurrency] = useState(me.currency);
  const isChanged = name.trim() !== me.name || country !== (me.country ?? '') || currency !== me.currency;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      { name: name.trim(), country: country || null, currency },
      // Dates are written for a country everywhere at once, so the app loads again when it changed.
      { onSuccess: () => changeCountry(country) }
    );
  };
  return (
    <Section title={t('You')}>
      <PictureRow />
      <form onSubmit={submit} className="flex flex-col gap-4 px-4 py-4">
        <Field
          label={t('Name')}
          required
          maxLength={80}
          autoComplete="name"
          value={name}
          onChange={event => setName(event.target.value)}
          hint={t('Your family and friends see it.')}
        />
        <Field label={t('Email')} value={me.email} disabled readOnly hint={t('You sign in with it.')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label={t('Country')}
            value={country}
            onChange={event => setCountry(event.target.value)}
            hint={t('Decides how dates are written.')}
          >
            <option value="">{t('Not chosen')}</option>
            {listCountries().map(item => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('Currency')}
            value={currency}
            onChange={event => setCurrency(event.target.value)}
            hint={t('Your totals are also shown in it, by the newest daily rate. Everything is kept in rupees.')}
          >
            <option value="INR">INR, {currencyName('INR')}</option>
            {currencies.data?.map(({ code, daily }) => (
              <option key={code} value={code} disabled={!daily && code !== currency}>
                {code}, {currencyName(code)}
                {!daily && ` (${t('no daily rate')})`}
              </option>
            ))}
          </SelectField>
        </div>
        <Problem error={save.error ?? currencies.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" look="main" disabled={!isChanged || !name.trim() || save.isPending}>
            {t('Save changes')}
          </Button>
          {save.isSuccess && !isChanged && <p role="status">{t('Saved.')}</p>}
        </div>
      </form>
    </Section>
  );
}

function PictureRow() {
  const me = useCurrentUser();
  const hasPicture = usePictures().data?.some(item => item.userId === me.id) ?? false;
  const set = useSetPicture();
  const remove = useRemovePicture();
  const isBusy = set.isPending || remove.isPending;
  return (
    <div className="flex flex-wrap items-center gap-4 px-4 py-4">
      <Avatar name={me.name} size="huge" />
      <div className="flex min-w-0 flex-1 basis-52 flex-col items-start gap-2">
        <div className="flex flex-wrap gap-2">
          <label
            className={`inline-flex h-(--control-h) cursor-pointer items-center gap-2 rounded-control border border-line px-3 font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-hover ${isBusy ? 'opacity-60' : ''}`}
          >
            <Camera size={16} aria-hidden="true" />
            {hasPicture ? t('Change picture') : t('Add a picture')}
            <input
              type="file"
              accept="image/*"
              disabled={isBusy}
              className="sr-only"
              onChange={event => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                input.value = '';
                if (file) set.mutate(file);
              }}
            />
          </label>
          {hasPicture && (
            <Button disabled={isBusy} onClick={() => remove.mutate()}>
              <Trash2 size={16} aria-hidden="true" />
              {t('Remove')}
            </Button>
          )}
        </div>
        <p className="text-small text-muted">
          {t('Only people who share a space or a group with you see it. It is made small before it is sent.')}
        </p>
        <Problem error={set.error ?? remove.error} />
      </div>
    </div>
  );
}

function LookSection() {
  const { theme, setTheme } = usePreferences();
  return (
    <Section title={t('On this device')}>
      <div className="flex flex-col gap-5 p-4">
        <TextChips legend={t('Theme')} options={THEMES} value={theme} onChange={setTheme} />
        <TextChips
          legend={t('Language')}
          options={LANGUAGE_OPTIONS}
          value={language}
          onChange={next => next !== language && changeLanguage(next)}
        />
        <p className="text-small text-muted">{t('Both are also at the top of every page.')}</p>
      </div>
    </Section>
  );
}
