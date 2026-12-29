import { Copy } from 'lucide-react';
import { useState } from 'react';
import { copyText } from '@/lib/copy';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';
import { t } from '@/lib/i18n';

interface CopyFieldProps {
  label: string;
  value: string;
  hint: string;
}

export function CopyField({ label, value, hint }: CopyFieldProps) {
  const [copied, setCopied] = useState<string>();
  const copy = () =>
    copyText(value).then(
      () => setCopied(value),
      () => setCopied(undefined)
    );
  return (
    <div className="w-full">
      <Field label={label} readOnly value={value} onFocus={event => event.target.select()} hint={hint} />
      <Button className="mt-2" onClick={() => void copy()}>
        <Copy size={16} />
        {copied === value ? t('Copied') : t('Copy')}
      </Button>
    </div>
  );
}
