import { useId, type ComponentProps, type ReactNode } from 'react';
import { translated } from '@/lib/i18n';

const BOX =
  'h-(--control-h) w-full rounded-control border border-field-line bg-surface px-3 placeholder:text-muted disabled:opacity-50 max-md:text-base';

interface Shared {
  label: string;
  hint?: ReactNode;
}

export function Field({ label, hint, ...props }: Shared & ComponentProps<'input'>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={BOX} {...props} />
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
