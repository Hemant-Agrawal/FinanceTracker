import { changeLanguage, language, LANGUAGES, type Language } from '@/lib/i18n';

/** The other languages, each in its own words, for someone who cannot read this one. */
export function LanguageLinks() {
  const others = (Object.entries(LANGUAGES) as [Language, string][]).filter(([value]) => value !== language);
  return (
    <span className="mt-1 flex flex-wrap justify-center gap-x-4">
      {others.map(([value, label]) => (
        <button
          key={value}
          type="button"
          lang={value}
          className="min-h-8 font-semibold underline underline-offset-4"
          onClick={() => changeLanguage(value)}
        >
          {label}
        </button>
      ))}
    </span>
  );
}
