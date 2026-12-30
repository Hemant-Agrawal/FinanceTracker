import { useMutation } from '@tanstack/react-query';
import { Camera, ScanLine, Upload } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useFileReader } from '@/data/api';
import { openReceipt } from '@/lib/open-receipt';
import type { Receipt } from '@/lib/receipt';
import { Problem } from '@/ui/field';
import { rich, t } from '@/lib/i18n';

/** Says what still has to be typed. A day that was not found stays as it was, which would look like it was read. */
function noteFor({ date, shop }: Receipt): string {
  const missing = [!shop && t('the shop'), !date && t('the day')].filter(Boolean).join(` ${t('and')} `);
  return missing
    ? t('Read from the receipt, but {missing} could not be found. Fill that in, and check the amount.', { missing })
    : t('Read from the receipt. Check the amount, the shop and the day.');
}

interface ReceiptButtonProps {
  receipt: Receipt | undefined;
  onRead: (receipt: Receipt, file: File) => void;
}

/**
 * Fills in an expense from a bill: a photo taken now, or a picture or PDF. The text recognition of this server reads it,
 * so it never leaves for another service.
 */
export function ReceiptButton({ receipt, onRead }: ReceiptButtonProps) {
  const reader = useFileReader();
  const { role } = useCurrentUser();
  const read = useMutation({ mutationFn: openReceipt, onSuccess: onRead });
  if (!reader.data) return null;
  if (!reader.data.canScan) {
    // Only an admin can do something about it.
    if (role !== 'admin') return null;
    return (
      <p className="text-center text-small text-muted">
        {rich('Bills cannot be scanned, because text recognition does not run. {link}', {
          link: (
            <Link to="/admin/reading" className="font-semibold text-accent hover:underline">
              {t('See why')}
            </Link>
          ),
        })}
      </p>
    );
  }
  const pick = (icon: ReactNode, label: string, props: ComponentProps<'input'>, className = '') => (
    <label
      className={`min-h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control px-3 font-semibold text-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-hover ${className || 'inline-flex'}`}
    >
      {icon}
      {label}
      <input
        type="file"
        {...props}
        className="sr-only"
        onChange={event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          // Lets the same photo be picked again.
          input.value = '';
          if (file) read.mutate(file);
        }}
      />
    </label>
  );
  return (
    <div className="mt-1 flex flex-col items-center gap-1 text-center">
      {read.isPending ? (
        <p role="status" className="flex min-h-(--control-h) items-center gap-1.5 font-semibold text-muted">
          <ScanLine size={16} aria-hidden="true" className="animate-pulse" />
          {t('Reading the bill…')}
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-x-1">
          {/* Only where a camera is at hand. A computer would open the same window twice. */}
          {pick(
            <Camera size={16} aria-hidden="true" />,
            t('Scan a bill'),
            { accept: 'image/*', capture: 'environment' },
            'hidden pointer-coarse:inline-flex'
          )}
          {pick(<Upload size={16} aria-hidden="true" />, receipt ? t('Upload another bill') : t('Upload a bill'), {
            accept: 'image/*,.pdf,application/pdf',
          })}
        </div>
      )}
      {receipt && !read.isPending && !read.error && (
        <p role="status" className="text-small text-muted">
          {noteFor(receipt)}
        </p>
      )}
      <Problem error={read.error} />
    </div>
  );
}
