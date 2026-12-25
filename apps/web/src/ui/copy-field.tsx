import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';

interface CopyFieldProps {
  label: string;
  value: string;
  hint: string;
}

export function CopyField({ label, value, hint }: CopyFieldProps) {
  const [copied, setCopied] = useState<string>();
  // Copying needs HTTPS or localhost. Elsewhere the text can still be selected by hand.
  const canCopy = 'clipboard' in navigator;
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => setCopied(value),
      () => setCopied(undefined)
    );
  return (
    <div className="w-full">
      <Field label={label} readOnly value={value} onFocus={event => event.target.select()} hint={hint} />
      {canCopy && (
        <Button className="mt-2" onClick={() => void copy()}>
          <Copy size={16} />
          {copied === value ? 'Copied' : 'Copy'}
        </Button>
      )}
    </div>
  );
}
