import { Languages, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { changeLanguage, language, LANGUAGES, t, type Language } from '@/lib/i18n';
import { usePreferences, type Theme } from '@/lib/preferences';
import { ChoiceMenu } from '@/ui/choice-menu';

export const THEMES: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: t('Light'), icon: Sun },
  { value: 'dark', label: t('Dark'), icon: Moon },
  { value: 'device', label: t('Same as device'), icon: Monitor },
];

export const LANGUAGE_OPTIONS = (Object.entries(LANGUAGES) as [Language, string][]).map(([value, label]) => ({
  value,
  label,
}));

export function ThemeMenu({ className }: { className: string }) {
  const { theme, setTheme } = usePreferences();
  const { icon: Icon, label } = THEMES.find(item => item.value === theme)!;
  return (
    <ChoiceMenu label={t('Theme')} value={theme} options={THEMES} onChange={setTheme} align="end">
      <button type="button" aria-label={`${t('Theme')}: ${label}`} title={t('Theme')} className={className}>
        <Icon size={19} aria-hidden="true" />
      </button>
    </ChoiceMenu>
  );
}

export function LanguageMenu({ className }: { className: string }) {
  return (
    <ChoiceMenu
      label={t('Language')}
      value={language}
      options={LANGUAGE_OPTIONS}
      onChange={next => next !== language && changeLanguage(next)}
      align="end"
    >
      <button
        type="button"
        aria-label={`${t('Language')}: ${LANGUAGES[language]}`}
        title={t('Language')}
        className={className}
      >
        <Languages size={19} aria-hidden="true" />
      </button>
    </ChoiceMenu>
  );
}
