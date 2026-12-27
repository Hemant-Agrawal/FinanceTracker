import type { AssetKind } from '@financetracker/contract';
import { ChartCandlestick, Layers, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AddAssetForm, ASSET_KINDS, KIND_GROUPS, kindInText, LOAN_KINDS } from '@/pages/asset-parts';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/entry-parts';

const FILES = [
  {
    to: '/investments/statement',
    label: 'Mutual funds',
    hint: 'From your CAS, one PDF for all',
    icon: TrendingUp,
    tint: 1,
  },
  {
    to: '/investments/trades',
    label: 'Stocks and ETFs',
    hint: 'From your broker’s file, or by hand',
    icon: ChartCandlestick,
    tint: 3,
  },
  {
    to: '/investments/demat',
    label: 'Everything in demat, and folios',
    hint: 'From the CAS of NSDL or CDSL, without what you paid',
    icon: Layers,
    tint: 2,
  },
];

/** Asks what it is first, and then only what fits that. */
export function AddWorth({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [kind, setKind] = useState<AssetKind>();
  const close = () => {
    setKind(undefined);
    onClose();
  };
  return (
    <Dialog
      title={kind ? `Add ${kindInText(kind)}` : 'What do you want to add?'}
      open={open}
      onOpenChange={next => !next && close()}
    >
      {kind ? (
        <AddAssetForm kind={kind} onDone={close} onBack={() => setKind(undefined)} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            {FILES.map(item => (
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
          {[...KIND_GROUPS, { title: 'Loans and money you owe', kinds: LOAN_KINDS as AssetKind[] }].map(group => (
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
