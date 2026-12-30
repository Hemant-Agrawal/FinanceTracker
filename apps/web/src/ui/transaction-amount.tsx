import type { Transaction } from '@richebutler/contract';
import { Amount } from '@/ui/amount';

/** Green for money that came, red for money that went, blue for money that only moved. */
export function directionOf(row: Transaction): 'in' | 'out' | 'moved' | null {
  if (row.type === 'opening' || row.amount === 0) return null;
  if (row.type === 'transfer') return 'moved';
  return row.amount > 0 ? 'in' : 'out';
}

const AMOUNTS = { in: 'text-gain', out: 'text-loss', moved: 'text-accent' };

interface TransactionAmountProps {
  row: Transaction;
  /** The account it is seen from. Money that moved is then shown as that account has it. */
  accountId?: string;
  className?: string;
}

/** The colour and the sign say the same, so it never depends on seeing colours. */
export function TransactionAmount({ row, accountId, className = '' }: TransactionAmountProps) {
  const direction = directionOf(row);
  return (
    <Amount
      value={row.amount}
      foreign={row.type === 'transfer' && row.targetId === accountId ? row.received : row.foreign}
      format={row.type === 'transfer' ? 'plain' : 'signed'}
      className={`font-semibold ${direction ? AMOUNTS[direction] : ''} ${className}`}
    />
  );
}
