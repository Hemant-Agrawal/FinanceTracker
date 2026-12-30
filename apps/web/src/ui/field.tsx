import { useId, type ComponentProps, type ReactNode } from 'react';
import { translated } from '@/lib/i18n';
import { MoneyInput, type MoneyInputProps } from '@/ui/money-input';

const BOX =
  'h-(--control-h) w-full rounded-control border border-field-line bg-surface px-3 placeholder:text-muted disabled:opacity-50 max-md:text-base';

interface Shared {
  label: string;
  hint?: ReactNode;
}

interface FieldProps {
  /** For an amount: gets commas while typing. Rupees, or another currency by its three letters. */
  money?: boolean | string;
}

export function Field({ label, hint, money, ...props }: Shared & FieldProps & ComponentProps<'input'>) {
  const id = useId();
  const shared = { id, 'aria-describedby': hint ? `${id}-hint` : undefined, className: BOX };
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {money ? (
        <MoneyInput {...shared} {...(props as MoneyInputProps)} currency={money === true ? undefined : money} />
      ) : (
        <input {...shared} {...props} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, hint, ...props }: Shared & ComponentProps<'textarea'>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="field-sizing-content min-h-20 w-full rounded-control border border-field-line bg-surface px-3 py-2 placeholder:text-muted max-md:text-base"
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, hint, children, ...props }: Shared & ComponentProps<'select'>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <select id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={BOX} {...props}>
        {children}
      </select>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Announced by screen readers as soon as it appears. */
export function Problem({ error }: { error: Error | string | null | undefined }) {
  if (!error) return null;
  return (
    <p role="alert" className="font-medium text-loss">
      {translated(typeof error === 'string' ? error : error.message)}
    </p>
  );
}
