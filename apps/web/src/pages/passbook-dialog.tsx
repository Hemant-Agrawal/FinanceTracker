import type { Asset } from '@richebutler/contract';
import { useState } from 'react';
import { useAssets } from '@/data/api';
import { t } from '@/lib/i18n';
import type { PassbookKind } from '@/lib/passbook';
import { spaceTitle } from '@/lib/wording';
import { AddAssetForm, ValueForm } from '@/pages/asset-parts';
import type { GivenPassbook } from '@/pages/passbook-fill';
import { Dialog } from '@/ui/dialog';
import { Problem, SelectField } from '@/ui/field';

const NEW = 'new';

interface PassbookDialogProps {
  kind: PassbookKind;
  given: GivenPassbook;
  onSaved: () => void;
  onCancel: () => void;
}

/** An EPF passbook or NPS statement that was chosen on the page for importing. */
export function PassbookDialog(props: PassbookDialogProps) {
  const { data, error } = useAssets('all');
  return (
    <Dialog
      title={props.kind === 'epf' ? t('EPF passbook') : t('NPS statement')}
      open
      onOpenChange={open => !open && props.onCancel()}
    >
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data && <Choice {...props} assets={data} />}
    </Dialog>
  );
}

function Choice({ kind, given, onSaved, onCancel, assets }: PassbookDialogProps & { assets: Asset[] }) {
  // Stays as it was at the start: one that is just being added must not change the form that still keeps its file.
  const [own] = useState(() => assets.filter(item => item.kind === kind && item.canEdit && !item.closedOn));
  const [id, setId] = useState(own[0]?.accountId ?? NEW);
  const item = own.find(one => one.accountId === id);
  return (
    <>
      {own.length > 0 && (
        <div className="mb-5">
          <SelectField label={t('Which one is it for?')} value={id} onChange={event => setId(event.target.value)}>
            {own.map(one => (
              <option key={one.accountId} value={one.accountId}>
                {one.name} ({[one.holder, spaceTitle(one.spaceName)].filter(Boolean).join(', ')})
              </option>
            ))}
            <option value={NEW}>{t('A new one')}</option>
          </SelectField>
        </div>
      )}
      {item ? (
        <ValueForm key={id} item={item} given={given} onDone={onSaved} onCancel={onCancel} />
      ) : (
        <AddAssetForm kind={kind} given={given} onDone={onSaved} onBack={onCancel} />
      )}
    </>
  );
}
