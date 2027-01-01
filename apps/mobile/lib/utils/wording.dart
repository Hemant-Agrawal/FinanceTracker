import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart';

/// What a new space starts with. Saved in English and only shown in the chosen language, as in the browser.
/// Names people chose themselves stay as they are.
String categoryTitle(Texts texts, String name) => switch (name) {
  'Bills' => texts.catBills,
  'Eating out' => texts.catEatingOut,
  'Fuel' => texts.catFuel,
  'Fun' => texts.catFun,
  'Groceries' => texts.catGroceries,
  'Health' => texts.catHealth,
  'Home' => texts.catHome,
  'Other spending' => texts.catOtherSpending,
  'Shopping' => texts.catShopping,
  'Travel' => texts.catTravel,
  'Interest' => texts.catInterest,
  'Other income' => texts.catOtherIncome,
  'Salary' => texts.catSalary,
  _ => name,
};

/// For a name in the middle of a sentence. German keeps its capitals there.
String lowered(Texts texts, String text) => texts.localeName == 'de' ? text : text.toLowerCase();

/// Several categories in one text, such as the name of a rate that counts for two of them.
String categoryTitles(Texts texts, String names) =>
    names.split(', ').map((name) => categoryTitle(texts, name)).join(', ');

/// The other way round, for what is saved.
String categoryNames(Texts texts, String titles) => titles
    .split(', ')
    .map((title) => _translated.where((name) => categoryTitle(texts, name) == title).firstOrNull ?? title)
    .join(', ');

/// The same for one that someone typed, with capitals or without.
String typedCategory(Texts texts, String typed) {
  final title = typed.trim();
  final word = title.toLowerCase();
  return _translated.where((name) => categoryTitle(texts, name).toLowerCase() == word).firstOrNull ?? title;
}

/// What a splitting group owes someone has a place in the books, named after the group.
const _place = 'Splitting: ';

/// Names the server makes itself, because no one chose them.
/// The ones whose title holds a text. The server only knows the English names, so a search tells it about these.
List<String> categoriesWith(Texts texts, String search) {
  final typed = search.trim().toLowerCase();
  if (typed.isEmpty) return const [];
  return [
    for (final name in _translated)
      if (categoryTitle(texts, name).toLowerCase().contains(typed)) name,
  ];
}

const _translated = [
  'Bills',
  'Eating out',
  'Fuel',
  'Fun',
  'Groceries',
  'Health',
  'Home',
  'Other spending',
  'Shopping',
  'Travel',
  'Interest',
  'Other income',
  'Salary',
];

String fixedName(Texts texts, String name) => switch (name) {
  'Opening balance' => texts.openingBalance,
  'Another space' => texts.anotherSpace,
  _ => name.startsWith(_place) ? name.substring(_place.length) : name,
};

/// Words in the middle of a sentence that stand out.
List<TextSpan> strongIn(String Function(String strong) sentence, String strong) {
  const place = '\u0000';
  final [before, after] = sentence(place).split(place);
  return [
    TextSpan(text: before),
    TextSpan(
      text: strong,
      style: const TextStyle(fontWeight: FontWeight.w700),
    ),
    TextSpan(text: after),
  ];
}

String spaceTitle(Texts texts, String name) => name == 'Private' ? texts.private : name;

/// Where the money of a transaction left or arrived.
String accountOf(Texts texts, Transaction row) {
  if (row.acrossSpaces && row.type == TransactionType.expense) return texts.paidBy(row.addedByName);
  return row.split != null && row.type == TransactionType.expense ? texts.yourShare : fixedName(texts, row.account);
}

/// Its category, or the other account for moved money.
String categoryOf(Texts texts, Transaction row) {
  if (row.refundOf != null) return texts.refundIn(categoryTitle(texts, row.category));
  // The client makes an empty list of what the server leaves empty.
  final more = (row.parts?.length ?? 0) - 1;
  if (more > 0) return texts.categoryAndMore(categoryTitle(texts, row.category), '$more');
  if (row.type != TransactionType.transfer) return categoryTitle(texts, fixedName(texts, row.category));
  if (row.family != null) return texts.paidFor(row.family!);
  return row.split != null && row.category.startsWith(_place) ? texts.paidThenSplit : fixedName(texts, row.category);
}

extension CanChange on Transaction {
  /// The same transactions as in the browser. What is fixed there is fixed here, and the server checks it again.
  bool get isEditable => canEdit && split == null && entryType != null && !acrossSpaces && refundOf == null;

  bool get isDeletable => canEdit && split == null;

  /// Its kind in the form. Empty for what nobody can type in, such as an opening balance.
  EntryType? get entryType => switch (type) {
    TransactionType.expense => EntryType.expense,
    TransactionType.income => EntryType.income,
    TransactionType.transfer => EntryType.transfer,
    _ => null,
  };
}

/// What the server calls money in a goal that nobody put in alone.
const sharedMoney = 'Shared money';

String personTitle(Texts texts, String name) => name == sharedMoney ? texts.sharedMoney : name;
