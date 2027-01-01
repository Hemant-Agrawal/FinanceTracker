import type { AssetKind } from '@richebutler/contract';
import { ChartCandlestick, Landmark, Layers, Plug, TrendingUp, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAccounts, useCurrentUser } from '@/data/api';
import { AddAssetForm, ASSET_KINDS, KIND_GROUPS, kindInText, LOAN_KINDS } from '@/pages/asset-parts';
import { NoAccount } from '@/pages/demat';
import { NewStockForm } from '@/pages/stock-forms';
import { Dialog } from '@/ui/dialog';
import { Problem, SelectField } from '@/ui/field';
import { IconTile } from '@/ui/icon-tile';
import { t } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';

const FILES = [
  {
    to: '/investments/statement',
    label: t('Mutual funds'),
    hint: t('From your CAS, one PDF for all'),
    icon: TrendingUp,
    tint: 1,
  },
  {
    to: '/investments/trades',
    label: t('Stocks and ETFs'),
    hint: t('From the file of your broker'),
    icon: ChartCandlestick,
    tint: 3,
  },
  {
    to: '/investments/brokers',
    label: t('From your broker'),
    hint: t('Zerodha, Upstox, Groww or INDmoney'),
    icon: Plug,
    tint: 4,
    feature: 'brokers' as const,
  },
  {
    to: '/investments/demat',
    label: t('Everything in demat, and folios'),
    hint: t('From the CAS of NSDL or CDSL, without what you paid'),
    icon: Layers,
    tint: 2,
  },
  {
    to: '/import',
    label: t('EPF passbook or NPS statement'),
    hint: t('Reads the value from the PDF'),
    icon: Landmark,
    tint: 5,
  },
];

function FileLinks() {
  const { features } = useCurrentUser();
  return (
    <div className="flex flex-col gap-2">
      {FILES.filter(item => !item.feature || features[item.feature]).map(item => (
        <Link
          key={item.to}
          to={item.to}
          className="flex items-center gap-3 rounded-card border border-line p-3 hover:bg-hover"
        >
          <IconTile icon={item.icon} tint={item.tint} />
          <span>
            <span className="block font-semibold">{item.label}</span>
            <span className="block text-small text-muted">{item.hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
}

/** Everything that brings in many investments at once. Each page shows what it changes before anything is saved. */
export function ImportWorth({ open, onClose }: DialogProps) {
  return (
    <Dialog title={t('What do you want to import?')} open={open} onOpenChange={next => !next && onClose()}>
      <FileLinks />
      <p className="mt-4 text-small text-muted">
        {t('You see what is new and what changes before anything is saved.')}
      </p>
    </Dialog>
  );
}

const STOCK = 'stock';
const LOANS = { title: t('Loans and money you owe'), kinds: LOAN_KINDS as AssetKind[] };

interface AddWorthProps extends DialogProps {
  /** On a page of its own, each kind stays apart. Empty for net worth, which has both. */
  only?: 'investments' | 'loans';
}

/** Asks what it is first, and then only what fits that. */
export function AddWorth({ open, onClose, only }: AddWorthProps) {
  const [kind, setKind] = useState<AssetKind | typeof STOCK>();
  const close = () => {
    setKind(undefined);
    onClose();
  };
  const groups = only === 'loans' ? [LOANS] : only === 'investments' ? KIND_GROUPS : [...KIND_GROUPS, LOANS];
  const title =
    kind === STOCK
      ? t('Add a stock by hand')
      : kind
        ? t('Add {kindInText}', { kindInText: kindInText(kind) })
        : t('What do you want to add?');
  return (
    <Dialog title={title} open={open} onOpenChange={next => !next && close()}>
      {kind === STOCK ? (
        <AddStock onDone={close} />
      ) : kind ? (
        <AddAssetForm kind={kind} onDone={close} onBack={() => setKind(undefined)} />
      ) : (
        <div className="flex flex-col gap-5">
          {!only && <FileLinks />}
          {only === 'investments' && (
            <section aria-label={t('Shares and funds')}>
              <h3 className="mb-1.5 font-semibold">{t('Shares and funds')}</h3>
              <div className="grid grid-cols-3 gap-2">
                <KindButton icon={ChartCandlestick} tint={3} label={t('Stock or ETF')} onClick={() => setKind(STOCK)} />
              </div>
              <p className="mt-1.5 text-small text-muted">
                {t('Mutual funds come from your CAS. Choose Import for that.')}
              </p>
            </section>
          )}
          {groups.map(group => (
            <section key={group.title} aria-label={group.title}>
              <h3 className="mb-1.5 font-semibold">{group.title}</h3>
              <div className="grid grid-cols-3 gap-2">
                {group.kinds.map(item => (
                  <KindButton key={item} {...ASSET_KINDS[item]} onClick={() => setKind(item)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </Dialog>
  );
}

interface KindButtonProps {
  icon: LucideIcon;
  tint: number;
  label: string;
  onClick: () => void;
}

function KindButton({ icon, tint, label, onClick }: KindButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-card border border-line px-1 py-2.5 text-small hover:bg-hover"
    >
      <IconTile icon={icon} tint={tint} />
      {label}
    </button>
  );
}

function AddStock({ onDone }: { onDone: () => void }) {
  const accounts = useAccounts('all');
  const [chosen, setChosen] = useState('');
  const usable = accounts.data?.filter(
    item => item.canEdit && item.kind === 'investment' && (!item.holds || item.holds === 'stock')
  );
  const account = usable?.find(item => item.id === chosen) ?? usable?.[0];
  if (usable && !account) {
    return (
      <NoAccount>
        {t('Use one account for each demat account. Its balance then shows what the shares are worth.')}
      </NoAccount>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <Problem error={accounts.error} />
      {account && (
        <>
          <SelectField
            label={t('Investment account')}
            value={account.id}
            onChange={event => setChosen(event.target.value)}
          >
            {usable!.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} ({spaceTitle(item.spaceName)})
              </option>
            ))}
          </SelectField>
          <NewStockForm accountId={account.id} onDone={onDone} />
        </>
      )}
    </div>
  );
}
