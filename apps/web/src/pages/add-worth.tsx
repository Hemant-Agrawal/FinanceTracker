import type { AssetKind } from '@richebutler/contract';
import { ChartCandlestick, Layers, Plug, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCurrentUser } from '@/data/api';
import { AddAssetForm, ASSET_KINDS, KIND_GROUPS, kindInText, LOAN_KINDS } from '@/pages/asset-parts';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/icon-tile';
import { t } from '@/lib/i18n';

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
    hint: t('From your broker’s file, or by hand'),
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
];

/** Asks what it is first, and then only what fits that. */
export function AddWorth({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { features } = useCurrentUser();
  const [kind, setKind] = useState<AssetKind>();
  const close = () => {
    setKind(undefined);
    onClose();
  };
  return (
    <Dialog
      title={kind ? t('Add {kindInText}', { kindInText: kindInText(kind) }) : t('What do you want to add?')}
      open={open}
      onOpenChange={next => !next && close()}
    >
      {kind ? (
        <AddAssetForm kind={kind} onDone={close} onBack={() => setKind(undefined)} />
      ) : (
        <div className="flex flex-col gap-5">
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
          {[...KIND_GROUPS, { title: t('Loans and money you owe'), kinds: LOAN_KINDS as AssetKind[] }].map(group => (
            <section key={group.title} aria-label={group.title}>
              <h3 className="mb-1.5 font-semibold">{group.title}</h3>
              <div className="grid grid-cols-3 gap-2">
                {group.kinds.map(item => (
                  <button
                    key={item}
                    onClick={() => setKind(item)}
                    className="flex flex-col items-center gap-1.5 rounded-card border border-line px-1 py-2.5 text-small hover:bg-hover"
                  >
                    <IconTile icon={ASSET_KINDS[item].icon} tint={ASSET_KINDS[item].tint} />
                    {ASSET_KINDS[item].label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </Dialog>
  );
}
