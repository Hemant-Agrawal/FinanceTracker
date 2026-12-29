import { useMutation } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react';
import { useFileReader } from '@/data/api';
import { openReceipt } from '@/lib/open-receipt';
import type { Receipt } from '@/lib/receipt';
import { Problem } from '@/ui/field';
import { t } from '@/lib/i18n';

/** Says what still has to be typed. A day that was not found stays as it was, which would look like it was read. */
function noteFor({ date, shop }: Receipt): string {
  const missing = [!shop && t('the shop'), !date && t('the day')].filter(Boolean).join(` ${t('and')} `);
  return missing
    ? t('Read from the receipt, but {missing} could not be found. Fill that in, and check the amount.', { missing })
    : t('Read from the receipt. Check the amount, the shop and the day.');
}

/** Fills in an expense from a photo. Only there when the server has text recognition. */
export function ReceiptButton({
  receipt,
  onRead,
}: {
  receipt: Receipt | undefined;
  onRead: (receipt: Receipt, file: File) => void;
}) {
  const canScan = useFileReader().data?.canScan;
  const read = useMutation({ mutationFn: openReceipt, onSuccess: onRead });
  if (!canScan) return null;
  return (
    <div className="mt-1 flex flex-col items-center gap-1 text-center">
      <label
        className={`inline-flex min-h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control px-3 font-semibold text-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-hover ${read.isPending ? 'opacity-60' : ''}`}
      >
        <ReceiptText size={16} aria-hidden="true" />
        {read.isPending ? t('Reading the receipt…') : receipt ? t('Read another receipt') : t('Fill in from a receipt')}
        <input
          type="file"
          accept="image/*,.pdf,application/pdf"
          disabled={read.isPending}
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
      {receipt && !read.isPending && !read.error && (
        <p role="status" className="text-small text-muted">
          {noteFor(receipt)}
        </p>
      )}
      <Problem error={read.error} />
    </div>
  );
}
