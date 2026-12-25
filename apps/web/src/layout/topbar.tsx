import { ChevronDown, Eye, EyeOff, Monitor, Moon, Sun } from 'lucide-react';
import { useCurrentUser } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { usePreferences, type Theme } from '@/lib/preferences';
import { Button } from '@/ui/button';
import { ChoiceMenu } from '@/ui/choice-menu';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'device', label: 'Same as device' },
];

const THEME_ICONS = { light: Sun, dark: Moon, device: Monitor };

export function Topbar() {
  const { setSpace, theme, setTheme, amountsHidden, toggleAmounts } = usePreferences();
  const ThemeIcon = THEME_ICONS[theme];
  const { spaces } = useCurrentUser();
  const space = useChosenSpace();
  const options = [
    { value: 'all', label: 'All my money', hint: 'Every space you belong to' },
    ...spaces.map(item => ({
      value: item.id,
      label: item.name,
      hint:
        item.kind === 'private'
          ? 'Only you can see this'
          : `Shared, you are ${item.role === 'viewer' ? 'a' : 'an'} ${item.role}`,
    })),
  ];
  const chosen = options.find(item => item.value === space)!.label;
  return (
    <header className="flex h-(--topbar-h) shrink-0 items-center gap-2 border-b border-line bg-surface px-4">
      <ChoiceMenu label="Space" value={space} options={options} onChange={setSpace}>
        <Button aria-label={`Space: ${chosen}`} className="max-w-60">
          <span className="truncate">{chosen}</span>
          <ChevronDown size={16} className="shrink-0 text-muted" />
        </Button>
      </ChoiceMenu>
      <Button
        look="quiet"
        icon
        className="ml-auto"
        onClick={toggleAmounts}
        aria-label="Hide amounts"
        aria-pressed={amountsHidden}
      >
        {amountsHidden ? <EyeOff size={18} /> : <Eye size={18} />}
      </Button>
      <ChoiceMenu label="Theme" value={theme} options={THEMES} onChange={setTheme} align="end">
        <Button look="quiet" icon aria-label="Theme">
          <ThemeIcon size={18} />
        </Button>
      </ChoiceMenu>
    </header>
  );
}
