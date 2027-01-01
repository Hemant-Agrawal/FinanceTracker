import type { Change, ChangeValue, HistoryItem } from '@richebutler/contract';
import { formatFullDay } from '@/lib/date';
import { t } from '@/lib/i18n';
import { formatForeign, formatMoney } from '@/lib/money';
import { categoryTitle, fixedName } from '@/lib/wording';

/** What each line of the history says. An unknown one still shows who did something, and to what. */
const ACTIONS: Record<string, string> = {
  'transaction.add': t('Added a transaction'),
  'transaction.update': t('Changed a transaction'),
  'transaction.delete': t('Deleted a transaction'),
  'transaction.restore': t('Brought back a transaction'),
  'transaction.tag': t('Changed the tags'),
  'transaction.refund': t('Noted money that came back'),
  'transaction.unrefund': t('Unlinked money that came back'),
  'transaction.share': t('Counted a payment for the family'),
  'transaction.unshare': t('Took a payment back from the family'),
  'review.all': t('Marked everything as checked'),
  'file.add': t('Added a file'),
  'file.remove': t('Deleted a file'),
  'import.create': t('Imported transactions'),
  'import.undo': t('Undid an import'),
  'statement.add': t('Kept the original of a statement'),
  'statement.remove': t('Deleted the original of a statement'),
  'file_password.save': t('Saved the password or hint of a file'),
  'file_password.remove': t('Deleted the password or hint of a file'),
  'account.create': t('Added an account'),
  'account.rate': t('Changed the exchange rate'),
  'account.count': t('Counted the cash'),
  'account.lock': t('Checked an account against the bank'),
  'account.unlock': t('Opened a checked account again'),
  'account.endings': t('Changed the last digits of an account'),
  'check.rate': t('Changed the savings interest'),
  'check.done': t('Closed a finding of the bank check'),
  'check.undone': t('Opened a finding of the bank check again'),
  'category.add': t('Added a category'),
  'category.change': t('Changed a category'),
  'category.remove': t('Deleted a category'),
  'tag.change': t('Renamed a tag'),
  'tag.remove': t('Deleted a tag'),
  'rule.save': t('Saved a rule'),
  'rule.remove': t('Deleted a rule'),
  'rule.apply': t('Applied a rule to older transactions'),
  'budget.set': t('Set a budget'),
  'budget.remove': t('Deleted a budget'),
  'bill.create': t('Added a bill or SIP'),
  'bill.update': t('Changed a bill or SIP'),
  'bill.remove': t('Removed a bill or SIP'),
  'bill.restore': t('Brought back a bill or SIP'),
  'bill.pay': t('Marked as paid'),
  'bill.skip': t('Skipped a payment'),
  'bill.undo': t('Undid the last payment'),
  'goal.add': t('Added a goal'),
  'goal.change': t('Changed a goal'),
  'goal.finish': t('Finished a goal'),
  'goal.reopen': t('Opened a goal again'),
  'goal.delete': t('Deleted a goal'),
  'goal.entry': t('Noted money for a goal'),
  'goal.entry_remove': t('Deleted a note of a goal'),
  'asset.add': t('Added something owned or owed'),
  'asset.change': t('Changed the details'),
  'asset.value': t('Entered what it is worth'),
  'asset.value_remove': t('Deleted a value'),
  'asset.close': t('Closed it'),
  'asset.reopen': t('Opened it again'),
  'asset.remove': t('Removed the details'),
  'holding.add': t('Added a trade'),
  'holding.remove': t('Deleted a trade'),
  'holding.price': t('Entered a price'),
  'cas.import': t('Imported an investment statement'),
  'demat.import': t('Imported an investment statement'),
  'broker.connect': t('Connected a broker'),
  'broker.disconnect': t('Disconnected a broker'),
  'broker.read': t('Read shares from a broker'),
  'broker.import': t('Updated shares from a broker'),
  'trades.import': t('Imported trades'),
  'holdings.undo': t('Undid an import'),
  'reward.save': t('Saved card rewards'),
  'reward.remove': t('Removed card rewards'),
  'reward.terms': t('Changed the bill, fee or goals of a card'),
  'reward.entry': t('Noted received or used rewards'),
  'reward.entry_remove': t('Deleted a note of rewards'),
  'split.add': t('Added a shared expense'),
  'split.change': t('Changed a shared expense'),
  'split.delete': t('Deleted a shared expense'),
  'split.restore': t('Brought back a shared expense'),
  'split.person': t('Added a friend'),
  'split.person_remove': t('Removed a friend'),
  'space.create': t('Created the space'),
  'space.delete': t('Deleted a group'),
  'invite.create': t('Invited someone'),
  'invite.cancel': t('Cancelled an invite'),
  'invite.decline': t('Said no to an invite'),
  'member.join': t('Joined'),
  'member.role': t('Changed a role'),
  'member.remove': t('Left or was removed'),
  'connection.ask': t('Asked someone to connect'),
  'connection.accept': t('Connected with someone'),
  'connection.decline': t('Said no to a connection'),
  'connection.end': t('Ended a connection'),
  'vault.add': t('Saved a card or bank details'),
  'vault.change': t('Changed a card or bank details'),
  'vault.delete': t('Deleted a card or bank details'),
  'vault.reveal': t('Looked at the full number'),
  'vault.share': t('Shared a card or bank details'),
  'vault.unshare': t('Stopped sharing a card or bank details'),
  'handover.change': t('Changed the family handover'),
  'handover.preview': t('Looked at the own family handover'),
  'handover.trust': t('Trusted someone with the family handover'),
  'handover.untrust': t('Stopped trusting someone with the family handover'),
  'handover.ask': t('Asked to open a family handover'),
  'handover.unask': t('Took back the request for a family handover'),
  'handover.open': t('A family handover opened'),
  'handover.read': t('Read a family handover'),
  'ai.connect': t('Connected an AI assistant'),
  'ai.disconnect': t('Disconnected an AI assistant'),
  'ai.approve': t('Approved a request of an AI assistant'),
  'ai.reject': t('Rejected a request of an AI assistant'),
  'ai.undo': t('Undid what an AI assistant did'),
  'api_key.add': t('Created an API key'),
  'api_key.remove': t('Deleted an API key'),
  'message_key.add': t('Connected a phone for bank messages'),
  'message_key.remove': t('Disconnected a phone for bank messages'),
  'gmail.connect': t('Connected Gmail'),
  'gmail.disconnect': t('Disconnected Gmail'),
  'data.export': t('Exported data'),
  'user.login': t('Logged in'),
  'user.password_used': t('Entered the right password'),
  'user.password': t('Changed the password'),
  'user.profile': t('Changed the profile'),
  'user.create': t('Created a login'),
  'user.join': t('Got a login'),
  'user.reset': t('Set a new password with a reset link'),
  'user.role': t('Changed a role'),
  'user.block': t('Blocked a login'),
  'user.unblock': t('Unblocked a login'),
  'reset.create': t('Created a reset link'),
  'reset.ask': t('Asked for a reset link by email'),
  'reset.cancel': t('Cancelled a reset link'),
  'two_factor.on': t('Turned on two-factor codes'),
  'two_factor.off': t('Turned off two-factor codes'),
  'passkey.add': t('Added a passkey'),
  'passkey.remove': t('Removed a passkey'),
  'server.setup': t('Set up this server'),
  'secret.change': t('Changed the secret of this server'),
  'backup.enable': t('Turned on backups'),
  'feature.change': t('Turned a feature on or off'),
  'email.change': t('Changed how this server sends email'),
  'email.remove': t('Forgot the mail server that was set up in the app'),
  'email.template': t('Changed the words of an email'),
  'reader.change': t('Changed the AI model that reads files'),
  'reader.remove': t('Turned off the AI model that reads files'),
};

export const sentenceOf = ({ action }: HistoryItem) => ACTIONS[action] ?? t('Changed something');

/** Actions whose words hold a text, because the server does not know the language of the app. */
export function actionsWith(text: string): string[] {
  const typed = text.trim().toLowerCase();
  return Object.keys(ACTIONS)
    .filter(action => ACTIONS[action]!.toLowerCase().includes(typed))
    .slice(0, 50);
}

type Format = (value: ChangeValue, change: Change) => string;

const text: Format = value => fixedName(String(value));
const day: Format = value => formatFullDay(String(value));
const percent: Format = value => `${Number(value) / 100}%`;
const yesNo: Format = value => (value ? t('Yes') : t('No'));
const category: Format = value =>
  [value]
    .flat()
    .map(name => categoryTitle(String(name)))
    .join(', ');
const money: Format = (value, { currency }) => {
  const one = (amount: number) => {
    if (!currency) return formatMoney(amount);
    const options = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions();
    return formatForeign({ currency, amount, decimals: options.maximumFractionDigits ?? 2 });
  };
  return [value]
    .flat()
    .map(item => one(Number(item)))
    .join(', ');
};
const words =
  (names: Record<string, string>): Format =>
  value =>
    names[String(value)] ?? String(value);

const role = words({ owner: t('Owner'), editor: t('Can add and change'), viewer: t('Can look') });
const type = words({ expense: t('Spent'), income: t('Received'), transfer: t('Moved') });
const frequency = words({
  once: t('Only once'),
  weekly: t('Every week'),
  monthly: t('Every month'),
  quarterly: t('Every 3 months'),
  half_yearly: t('Every 6 months'),
  yearly: t('Every year'),
});

/** What a field is called, and how its values are written. Without a way to write them, only its name is shown. */
const FIELDS: Record<string, { label: string; format?: Format }> = {
  account: { label: t('Account'), format: text },
  accounts: { label: t('Accounts'), format: text },
  amount: { label: t('Amount'), format: money },
  annualFee: { label: t('Yearly fee'), format: money },
  cap: { label: t('Limit') },
  carry: { label: t('Move what is left to the next month'), format: yesNo },
  category: { label: t('Category'), format: category },
  closedOn: { label: t('Closed on'), format: day },
  date: { label: t('Date'), format: day },
  description: { label: t('Description'), format: text },
  earn: { label: t('What it earns') },
  endDate: { label: t('Ends on'), format: day },
  endings: { label: t('Last digits'), format: text },
  exchangeRate: { label: t('Exchange rate'), format: value => `₹${Number(value) / 1_000_000}` },
  feeDate: { label: t('Fee was charged on'), format: day },
  frequency: { label: t('How often'), format: frequency },
  goals: { label: t('Goals'), format: money },
  hidden: { label: t('Hidden'), format: yesNo },
  invested: { label: t('Invested'), format: money },
  loanPayment: { label: t('Payment for a loan'), format: words({ emi: t('EMI'), prepayment: t('Prepayment') }) },
  lockedUntil: { label: t('Checked until'), format: day },
  maturesOn: { label: t('Matures on'), format: day },
  maturityValue: { label: t('Value at maturity'), format: money },
  monthly: { label: t('Each month'), format: money },
  name: { label: t('Name'), format: category },
  nextDue: { label: t('Next payment'), format: day },
  paidBy: { label: t('Paid by'), format: text },
  parts: { label: t('Parts'), format: money },
  per: { label: t('What it earns') },
  person: { label: t('Person'), format: text },
  pointValue: { label: t('Worth of a point') },
  price: { label: t('Price'), format: value => formatMoney(Math.round(Number(value) / 100)) },
  priceDate: { label: t('Price of'), format: day },
  provider: { label: t('Bank or company'), format: text },
  rate: { label: t('Yearly interest'), format: percent },
  rateDate: { label: t('Rate of'), format: day },
  remindDaysBefore: { label: t('Remind days before'), format: text },
  rename: { label: t('Rename to'), format: text },
  role: { label: t('Role'), format: role },
  rules: { label: t('Special rates'), format: category },
  savingsRate: { label: t('Yearly interest'), format: percent },
  statementDay: { label: t('Statement day'), format: text },
  tags: { label: t('Tags'), format: text },
  target: { label: t('Target'), format: money },
  targetDate: { label: t('Until'), format: day },
  text: { label: t('Text'), format: text },
  toAccount: { label: t('To account'), format: text },
  type: { label: t('Kind'), format: type },
  validMonths: { label: t('Months until points expire'), format: text },
  value: { label: t('Worth'), format: money },
  valueDate: { label: t('Value of'), format: day },
};

const isEmpty = (value: ChangeValue) => value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** Such as "Amount", "₹900" and "₹950". A list is joined, and nothing at all shows as a dash. */
export function describeChange(change: Change): { label: string; from?: string; to?: string } {
  const known = FIELDS[change.field];
  if (!known) return { label: change.field };
  const { label, format } = known;
  if (!format) return { label };
  const show = (value: ChangeValue) => {
    if (isEmpty(value)) return '–';
    return Array.isArray(value) && format === text ? value.join(', ') : format(value, change);
  };
  return { label, from: show(change.from), to: show(change.to) };
}
