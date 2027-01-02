import type { Account } from '@richebutler/contract';
import { ArrowLeft, Check, ChevronRight, Percent, Users } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useAccounts, useAddCategory, useCategories, useCurrentUser, useGroups, useSplitNow } from '@/data/api';
import type { AddStart, SplitStart } from '@/layout/add';
import { today } from '@/lib/date';
import { t } from '@/lib/i18n';
import { sumMoney } from '@/lib/money';
import { useSuggestedChoice } from '@/pages/suggested';
import { ReceiptButton } from '@/pages/receipt-button';
import { describeShares, EQUAL, readShares, ShareEditor } from '@/pages/share-editor';
import { companyOf, FriendChips, GroupTile, NOBODY, useSharers } from '@/pages/split-with';
import { AccountSelect } from '@/ui/account-select';
import { Avatar, AvatarStack } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { CategoryPicker } from '@/ui/category-picker';
import { DayField } from '@/ui/day-field';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormEnd, LineInput, MoneyPanel, Tiles } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { TILE, TileText } from '@/ui/tile';

/** The first is the form itself. The others slide in over it, as the settings do in the menu. */
type Step = 'form' | 'with' | 'how' | 'payer';

/** Closed when empty. */
export function SplitSheet({ start, onClose }: { start: AddStart | undefined; onClose: () => void }) {
  return (
    <Dialog title={t('Split an expense')} open={start !== undefined} onOpenChange={open => !open && onClose()}>
      {start && <SplitForm start={start.split ?? {}} receipt={start.receipt} onDone={onClose} />}
    </Dialog>
  );
}

function SplitForm({
  start,
  receipt: first,
  onDone,
}: {
  start: SplitStart;
  receipt: AddStart['receipt'];
  onDone: () => void;
}) {
  const { spaces } = useCurrentUser();
  const own = spaces.find(item => item.kind === 'private')!.id;
  const accounts = useAccounts('all');
  const groups = useGroups();
  const split = useSplitNow();
  const [step, setStep] = useState<Step>('form');
  const [receipt, setReceipt] = useState(first);
  const [amountText, setAmountText] = useState(start.amount ?? first?.amount ?? '');
  const [description, setDescription] = useState(start.description ?? first?.shop ?? '');
  const [day, setDay] = useState(start.day ?? first?.date ?? today());
  const [accountId, setAccountId] = useState(start.accountId ?? '');
  const [chosen, setChosen] = useState({ ...NOBODY, groupId: start.groupId, friends: start.friends ?? [] });
  const [shares, setShares] = useState(EQUAL);
  const [paidBy, setPaidBy] = useState('me');
  /** Someone else paid, but it is not known yet who can be chosen. */
  const [asksPayer, setAsksPayer] = useState(false);
  const [problem, setProblem] = useState<string>();
  const people = useSharers(chosen);
  const categories = useCategories(own);
  const addCategory = useAddCategory(own);
  const { category, isSuggested, choose } = useSuggestedChoice(own, 'expense', description, start.category);

  const canPay = (item: Account) =>
    // Shared expenses are kept in rupees, and nobody pays them out of their funds.
    item.canEdit && item.spaceId === own && !item.foreign && ['bank', 'cash', 'card', 'other'].includes(item.kind);
  const payable = accounts.data?.filter(canPay) ?? [];
  const account = payable.find(item => item.id === accountId) ?? payable[0];
  const amount = Math.max(0, sumMoney(amountText) ?? 0);
  const group = groups.data?.find(item => item.id === chosen.groupId);
  const payer = people.find(person => person.key === paidBy);
  const paidByMe = paidBy === 'me';
  const isChosen = people.length > 1;

  const pickCompany = (next: typeof chosen) => {
    setChosen(next);
    setShares(EQUAL);
    setPaidBy('me');
  };
  const askPayer = () => {
    setAsksPayer(true);
    setStep(isChosen ? 'payer' : 'with');
  };
  const leaveWith = () => setStep(!isChosen ? 'form' : asksPayer ? 'payer' : 'how');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Enter in one of the steps goes back to the form, not past it.
    if (step !== 'form') return setStep('form');
    if (split.isPending) return;
    if (amount <= 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    if (!isChosen) return setProblem(t('Choose who to split with.'));
    if (!category) return setProblem(t('Choose a category.'));
    const parts = readShares(shares, people, amount);
    if (typeof parts === 'string') return setProblem(parts);
    setProblem(undefined);
    split.mutate(
      {
        company: companyOf(chosen),
        date: day,
        description,
        amount,
        category,
        paidBy,
        split: parts,
        accountId: paidByMe ? (account?.id ?? null) : null,
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form data-wide onSubmit={submit} className="flex flex-col gap-5">
      <div className="relative -mx-5 overflow-x-clip">
        <Panel isShown={step === 'form'} isFirst>
          <Tiles>
            <DayField value={day} onChange={setDay} />
            {paidByMe && payable.length > 0 && (
              <AccountSelect label={t('From')} accounts={payable} value={account?.id ?? ''} onChange={setAccountId} />
            )}
          </Tiles>
          <MoneyPanel type="expense">
            <div className="flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <BigAmount value={amountText} onChange={setAmountText} sums />
              <div
                role="group"
                aria-label={t('Paid by')}
                className="flex items-center gap-1 rounded-full bg-surface p-1"
              >
                <span className="pr-1 pl-2.5 text-small text-muted">{t('Paid by')}</span>
                <PayerButton isOn={paidByMe} onClick={() => setPaidBy('me')}>
                  {t('You')}
                </PayerButton>
                <PayerButton isOn={!paidByMe} onClick={askPayer}>
                  {paidByMe ? t('Someone else') : (payer?.name ?? t('Someone else'))}
                </PayerButton>
              </div>
            </div>
            <LineInput name="description" hint={t('What was it for?')} value={description} onChange={setDescription} />
            <ReceiptButton
              receipt={receipt}
              onRead={read => {
                if (read.amount) setAmountText(read.amount);
                if (read.shop) setDescription(read.shop);
                if (read.date) setDay(read.date);
                setReceipt(read);
              }}
            />
          </MoneyPanel>
          <Tiles>
            <button type="button" className={TILE} onClick={() => setStep('with')}>
              <TileText
                icon={Users}
                tint={3}
                label={t('Split with')}
                value={
                  !isChosen
                    ? t('Choose a group or friends')
                    : (group?.name ??
                      people
                        .filter(person => person.key !== 'me')
                        .map(person => person.name)
                        .join(', '))
                }
              />
              {isChosen && <AvatarStack names={people.map(person => person.name)} shown={3} />}
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
            </button>
            {isChosen && (
              <button type="button" className={TILE} onClick={() => setStep('how')}>
                <TileText
                  icon={Percent}
                  tint={1}
                  label={t('How to split')}
                  value={describeShares(shares, people, amount)}
                />
                <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
              </button>
            )}
          </Tiles>
          <CategoryPicker
            kind="expense"
            spaceId={own}
            names={categories.data?.expense}
            value={category}
            hint={isSuggested ? t('Suggested. Tap another one if it does not fit.') : undefined}
            onChange={choose}
            onAdd={(name, done) => addCategory.mutate({ kind: 'expense', name }, { onSuccess: done })}
          />
        </Panel>

        <Panel isShown={step === 'with'} title={t('Split with')} onBack={() => setStep('form')}>
          <Problem error={groups.error} />
          <div>
            <h3 className="mb-1.5 text-small font-semibold text-muted">{t('Groups')}</h3>
            <ul className="divide-y divide-line rounded-card border border-line">
              {groups.data
                ?.filter(item => item.role !== 'viewer' && item.people > 1)
                .map(item => (
                  <li key={item.id}>
                    <Row
                      isOn={chosen.groupId === item.id}
                      onClick={() => {
                        pickCompany({ groupId: item.id, friends: [] });
                        setStep(asksPayer ? 'payer' : 'how');
                      }}
                    >
                      <GroupTile name={item.name} small />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item.name}</span>
                        <span className="block text-small text-muted">
                          {item.people} {t('people')}
                        </span>
                      </span>
                    </Row>
                  </li>
                ))}
              {groups.data?.length === 0 && <li className="px-3 py-2.5 text-muted">{t('No group yet.')}</li>}
            </ul>
          </div>
          <div>
            <h3 className="mb-1.5 text-small font-semibold text-muted">{t('Or friends')}</h3>
            <FriendChips chosen={chosen.friends} onChange={friends => pickCompany({ groupId: undefined, friends })} />
          </div>
        </Panel>

        <Panel isShown={step === 'how'} title={t('How to split')} onBack={() => setStep('form')}>
          {isChosen && <ShareEditor people={people} amount={amount} value={shares} onChange={setShares} />}
        </Panel>

        <Panel isShown={step === 'payer'} title={t('Who paid?')} onBack={() => setStep('form')}>
          <ul className="divide-y divide-line rounded-card border border-line">
            {people.map(person => (
              <li key={person.key}>
                <Row
                  isOn={paidBy === person.key}
                  onClick={() => {
                    setPaidBy(person.key);
                    setAsksPayer(false);
                    setStep('form');
                  }}
                >
                  <Avatar name={person.name} />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {person.key === 'me' ? t('You') : person.name}
                  </span>
                </Row>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <FormEnd>
        {step === 'form' ? (
          <>
            <Problem error={problem ?? accounts.error ?? categories.error ?? addCategory.error ?? split.error} />
            <Button type="submit" look="main" disabled={split.isPending || !accounts.data} className="h-11">
              {split.isPending ? t('Saving…') : t('Save and split')}
            </Button>
          </>
        ) : (
          <Button
            look="main"
            className="h-11"
            onClick={step === 'with' ? leaveWith : () => setStep('form')}
            disabled={step === 'with' && !isChosen}
          >
            {step === 'with' ? t('Next') : t('Done')}
          </Button>
        )}
      </FormEnd>
    </form>
  );
}

interface PanelProps {
  isShown: boolean;
  /** Waits on the left. The others wait on the right. */
  isFirst?: boolean;
  title?: string;
  onBack?: () => void;
  children: ReactNode;
}

/** One of several views in the same place. The one that is shown decides how high the window is. */
function Panel({ isShown, isFirst = false, title, onBack, children }: PanelProps) {
  const place = isShown
    ? 'cascade relative'
    : `invisible absolute inset-x-0 top-0 h-full overflow-hidden ${isFirst ? '-translate-x-full' : 'translate-x-full'}`;
  return (
    <div inert={!isShown} className={`menu-slide ${isFirst ? 'from-back' : ''} flex flex-col gap-5 px-5 ${place}`}>
      {title && (
        <div className="-mt-1 flex items-center gap-1">
          <Button look="quiet" icon aria-label={t('Back')} onClick={onBack} className="-ml-2">
            <ArrowLeft size={18} />
          </Button>
          <h2 className="text-section font-semibold">{title}</h2>
        </div>
      )}
      {children}
    </div>
  );
}

function PayerButton({ isOn, onClick, children }: { isOn: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={`h-(--control-h-small) max-w-40 truncate rounded-full px-3 font-semibold transition-colors ${isOn ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'}`}
    >
      {children}
    </button>
  );
}

function Row({ isOn, onClick, children }: { isOn: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-hover focus-visible:-outline-offset-2 aria-pressed:bg-accent-soft"
    >
      {children}
      {isOn && <Check size={18} aria-hidden="true" className="shrink-0 text-accent" />}
    </button>
  );
}
