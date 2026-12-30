import { Check, Eye, EyeOff, LoaderCircle, type LucideIcon } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { t } from '@/lib/i18n';

const BUTTON =
  'flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] px-4 text-[16px] font-semibold transition-colors';
export const MAIN_BUTTON = `${BUTTON} bg-accent text-on-accent hover:bg-[#a9b9ff]`;
const PLAIN_BUTTON = `${BUTTON} bg-white/6 hover:bg-white/12`;

export const TEXT_LINK = 'min-h-10 rounded-[4px] font-semibold text-accent underline-offset-4 hover:underline';

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="text-[32px] leading-[1.05] font-bold tracking-[-0.035em] text-balance sm:text-[40px]">{title}</h1>
      {children && <p className="mt-3 text-[16px] leading-6 text-[#e8eae9]/65">{children}</p>}
    </div>
  );
}

interface ActionButtonProps extends ComponentProps<'button'> {
  icon: LucideIcon;
  busy?: boolean;
  plain?: boolean;
}

/** Stays focusable while busy, so the keyboard does not lose its place, but cannot be pressed twice. */
export function ActionButton({ icon: Icon, busy = false, plain, children, onClick, ...props }: ActionButtonProps) {
  return (
    <button
      type="button"
      aria-disabled={busy}
      className={`${plain ? PLAIN_BUTTON : MAIN_BUTTON} aria-disabled:cursor-default aria-disabled:opacity-80`}
      onClick={event => (busy ? event.preventDefault() : onClick?.(event))}
      {...props}
    >
      {busy ? <LoaderCircle size={18} className="spinner" aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}
      {children}
      {busy && <span className="sr-only">{t(', please wait')}</span>}
    </button>
  );
}

interface NightFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: string;
  error?: string;
}

export function NightField({ label, hint, error, type, ...props }: NightFieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] leading-5 font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && shown ? 'text' : type}
          aria-invalid={error !== undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-[52px] w-full rounded-[10px] border border-white/14 bg-white/6 pl-4 text-[16px] outline-none focus:border-accent focus:ring-3 focus:ring-accent/30 aria-invalid:border-loss ${isPassword ? 'pr-14' : 'pr-4'}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-label={shown ? t('Hide password') : t('Show password')}
            className="absolute top-1.5 right-1.5 flex size-10 items-center justify-center rounded-[8px] text-[#e8eae9]/65 hover:text-[#e8eae9]"
          >
            {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 text-[14px] leading-5 ${error ? 'text-loss' : 'text-[#e8eae9]/65'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

/** A message about the whole form, above its first field. */
export function FormMessage({ children, isError }: { children: ReactNode; isError?: boolean }) {
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-[10px] border px-4 py-3 text-[14px] leading-5 ${isError ? 'border-loss/60 text-loss' : 'border-white/14 bg-white/6'}`}
    >
      {children}
    </p>
  );
}

export function PasswordRules({ rules }: { rules: { label: string; met: boolean }[] }) {
  return (
    <ul className="space-y-1 text-[14px] leading-5">
      {rules.map(({ label, met }) => (
        <li key={label} className={`flex items-center gap-2 ${met ? '' : 'text-[#e8eae9]/65'}`}>
          <span
            aria-hidden="true"
            className={`flex size-4 items-center justify-center rounded-full ${met ? 'bg-accent text-on-accent' : 'border border-white/40'}`}
          >
            {met && <Check size={11} strokeWidth={3} />}
          </span>
          {label}
          <span className="sr-only">{met ? t(', done') : t(', not yet')}</span>
        </li>
      ))}
    </ul>
  );
}
