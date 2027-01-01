import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler_api/api.dart' show Change, HistoryItem;

Map<String, String> _sentences = const {};

/// Has to be done before the history is drawn. The words come from the website, see `npm run words` there.
Future<void> loadHistoryWords() async {
  if (_sentences.isEmpty) _sentences = (await readWords('history')).cast();
}

/// What a line of the history says. An unknown one still shows who did something, and to what.
String sentenceOf(Texts texts, HistoryItem item) => serverText(texts, _sentences[item.action] ?? 'Changed something');

/// Actions whose words hold a text, because the server does not know the language of the app.
List<String> actionsWith(Texts texts, String text) {
  final typed = text.trim().toLowerCase();
  if (typed.isEmpty) return const [];
  return [
    for (final MapEntry(key: action, value: words) in _sentences.entries)
      if (serverText(texts, words).toLowerCase().contains(typed)) action,
  ].take(50).toList();
}

/// What people look for, with the first parts of the actions that belong to it. As in the browser.
List<(String, List<String>)> historyAreas(Texts texts) => [
  (texts.transactions, const ['transaction', 'file', 'import', 'statement', 'file_password', 'review']),
  (texts.accounts, const ['account', 'check']),
  (texts.cards, const ['vault', 'reward']),
  (texts.areaBills, const ['bill', 'budget', 'goal']),
  (texts.areaInvestments, const ['asset', 'holding', 'holdings', 'cas', 'demat', 'broker', 'trades']),
  (texts.splitting, const ['split']),
  (texts.areaCategories, const ['category', 'rule', 'tag']),
  (texts.people, const ['space', 'invite', 'member', 'connection', 'handover']),
  (texts.areaLogin, const ['user', 'reset', 'two_factor', 'passkey', 'ai', 'api_key', 'message_key', 'gmail', 'data']),
];

typedef _Format = String Function(Texts texts, Object value, Change change);

String _text(Texts texts, Object value, Change change) => fixedName(texts, '$value');
String _day(Texts texts, Object value, Change change) => Day('$value').full(texts.localeName);
String _percent(Texts texts, Object value, Change change) => rateText((value as num).round());
String _yesNo(Texts texts, Object value, Change change) => serverText(texts, value == true ? 'Yes' : 'No');
String _category(Texts texts, Object value, Change change) => categoryTitle(texts, '$value');
String _money(Texts texts, Object value, Change change) {
  final currency = change.currency ?? rupee;
  return formatMoney((value as num).round(), currency: currency, decimals: _decimalsOf(currency));
}

String _rate(Texts texts, Object value, Change change) => '₹${(value as num) / 1000000}';
String _price(Texts texts, Object value, Change change) => formatMoney(((value as num) / 100).round());

/// The few that are not counted in hundredths.
int _decimalsOf(String currency) => switch (currency) {
  'JPY' || 'KRW' || 'VND' || 'CLP' || 'ISK' || 'UGX' || 'XAF' || 'XOF' || 'XPF' || 'PYG' || 'RWF' => 0,
  'KWD' || 'BHD' || 'OMR' || 'JOD' || 'TND' || 'IQD' || 'LYD' => 3,
  _ => 2,
};

_Format _words(Map<String, String> names) =>
    (texts, value, _) => serverText(texts, names['$value'] ?? '$value');

/// What a field is called, in the words of the website, and how its values are written. Without a way to write them,
/// only its name is shown.
final Map<String, (String, _Format?)> _fields = {
  'account': ('Account', _text),
  'accounts': ('Accounts', _text),
  'amount': ('Amount', _money),
  'annualFee': ('Yearly fee', _money),
  'cap': ('Limit', null),
  'carry': ('Move what is left to the next month', _yesNo),
  'category': ('Category', _category),
  'closedOn': ('Closed on', _day),
  'date': ('Date', _day),
  'description': ('Description', _text),
  'earn': ('What it earns', null),
  'endDate': ('Ends on', _day),
  'endings': ('Last digits', _text),
  'exchangeRate': ('Exchange rate', _rate),
  'feeDate': ('Fee was charged on', _day),
  'frequency': (
    'How often',
    _words(const {
      'once': 'Only once',
      'weekly': 'Every week',
      'monthly': 'Every month',
      'quarterly': 'Every 3 months',
      'half_yearly': 'Every 6 months',
      'yearly': 'Every year',
    }),
  ),
  'goals': ('Goals', _money),
  'hidden': ('Hidden', _yesNo),
  'invested': ('Invested', _money),
  'loanPayment': ('Payment for a loan', _words(const {'emi': 'EMI', 'prepayment': 'Prepayment'})),
  'lockedUntil': ('Checked until', _day),
  'maturesOn': ('Matures on', _day),
  'maturityValue': ('Value at maturity', _money),
  'monthly': ('Each month', _money),
  'name': ('Name', _category),
  'nextDue': ('Next payment', _day),
  'paidBy': ('Paid by', _text),
  'parts': ('Parts', _money),
  'per': ('What it earns', null),
  'person': ('Person', _text),
  'pointValue': ('Worth of a point', null),
  'price': ('Price', _price),
  'priceDate': ('Price of', _day),
  'provider': ('Bank or company', _text),
  'rate': ('Yearly interest', _percent),
  'rateDate': ('Rate of', _day),
  'remindDaysBefore': ('Remind days before', _text),
  'rename': ('Rename to', _text),
  'role': ('Role', _words(const {'owner': 'Owner', 'editor': 'Can add and change', 'viewer': 'Can look'})),
  'rules': ('Special rates', _category),
  'savingsRate': ('Yearly interest', _percent),
  'statementDay': ('Statement day', _text),
  'tags': ('Tags', _text),
  'target': ('Target', _money),
  'targetDate': ('Until', _day),
  'text': ('Text', _text),
  'toAccount': ('To account', _text),
  'type': ('Kind', _words(const {'expense': 'Spent', 'income': 'Received', 'transfer': 'Moved'})),
  'validMonths': ('Months until points expire', _text),
  'value': ('Worth', _money),
  'valueDate': ('Value of', _day),
};

/// Such as "Amount", "₹900" and "₹950". A list is joined, and nothing at all shows as a dash.
({String label, String? from, String? to}) describeChange(Texts texts, Change change, {required bool hidesAmounts}) {
  final known = _fields[change.field];
  if (known == null) return (label: change.field, from: null, to: null);
  final (name, format) = known;
  final label = serverText(texts, name);
  if (format == null) return (label: label, from: null, to: null);
  final isHidden = hidesAmounts && (format == _money || format == _price);
  String one(Object value) {
    if (isHidden) return '₹••••';
    try {
      return format(texts, value, change);
      // A newer server can send another kind of value. The line is still worth showing.
      // ignore: avoid_catching_errors
    } on TypeError {
      return '$value';
    } on FormatException {
      return '$value';
    }
  }

  String show(Object? value) {
    final values = [
      for (final item in value is List ? value : [value])
        if (item != null && item != '') one(item),
    ];
    return values.isEmpty ? '–' : values.join(', ');
  }

  return (label: label, from: show(change.from), to: show(change.to));
}
