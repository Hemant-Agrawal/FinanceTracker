import { CalendarDays, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/lib/i18n';
import { periods } from '@/lib/periods';
import { Button } from '@/ui/button';
import { ChoiceMenu } from '@/ui/choice-menu';
import { DayField } from '@/ui/day-field';

interface PeriodPickerProps {
  from?: string;
  to?: string;
  /** Empty texts for no limit. */
  onChange: (period: { from: string; to: string }) => void;
}

/** A usual period, or any two days. */
export function PeriodPicker({ from, to, onChange }: PeriodPickerProps) {
  const [isOwn, setOwn] = useState(false);
  const usual = periods();
  const known = usual.findIndex(item => item.from === from && item.to === to);
  const value = isOwn ? 'own' : !from && !to ? 'all' : known >= 0 ? String(known) : 'own';
  const options = [
    ...usual.map((item, index) => ({ value: String(index), label: item.label })),
    { value: 'all', label: t('Any time') },
    { value: 'own', label: t('Own dates') },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ChoiceMenu
        label={t('Period')}
        value={value}
        options={options}
        onChange={next => {
          setOwn(next === 'own');
          const chosen = usual[Number(next)];
          if (next === 'all') onChange({ from: '', to: '' });
          else if (chosen) onChange({ from: chosen.from, to: chosen.to });
        }}
      >
        <Button>
          <CalendarDays size={16} aria-hidden="true" />
          {options.find(item => item.value === value)!.label}
          <ChevronDown size={14} aria-hidden="true" className="text-muted" />
        </Button>
      </ChoiceMenu>
      {value === 'own' && (
        <>
          <DayField
            look="button"
            optional
            label={t('From')}
            value={from ?? ''}
            max={to || undefined}
            onChange={day => onChange({ from: day, to: to ?? '' })}
          />
          <DayField
            look="button"
            optional
            label={t('To')}
            value={to ?? ''}
            min={from || undefined}
            onChange={day => onChange({ from: from ?? '', to: day })}
          />
        </>
      )}
    </div>
  );
}
