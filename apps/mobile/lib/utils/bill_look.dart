import 'package:flutter/widgets.dart' show IconData;
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler_api/api.dart';

typedef BillLook = ({String label, String hint, IconData icon, int tint});

/// The words and picture of a kind of payment, and what to ask for its name. The same as in the browser.
BillLook billLook(Texts texts, BillKind kind) => switch (kind) {
  BillKind.subscription => (label: texts.billSubscription, hint: texts.hintSubscription, icon: LucideIcons.tv, tint: 3),
  BillKind.sip => (label: 'SIP', hint: texts.hintSip, icon: LucideIcons.trendingUp, tint: 1),
  BillKind.emi => (label: 'EMI', hint: texts.hintEmi, icon: LucideIcons.landmark, tint: 2),
  BillKind.insurance => (label: texts.kindInsurance, hint: texts.hintInsurance, icon: LucideIcons.shieldCheck, tint: 5),
  BillKind.card => (label: texts.billCard, hint: texts.hintCard, icon: LucideIcons.creditCard, tint: 4),
  BillKind.income => (label: texts.billIncome, hint: texts.hintIncome, icon: LucideIcons.coins, tint: 1),
  _ => (label: texts.billBill, hint: texts.hintBill, icon: LucideIcons.receiptText, tint: 0),
};

/// In the order they are offered.
const billKinds = [
  BillKind.bill,
  BillKind.subscription,
  BillKind.sip,
  BillKind.emi,
  BillKind.insurance,
  BillKind.card,
  BillKind.income,
];

List<(Frequency, String)> frequencies(Texts texts) => [
  (Frequency.monthly, texts.everyMonth),
  (Frequency.weekly, texts.everyWeek),
  (Frequency.quarterly, texts.every3Months),
  (Frequency.halfYearly, texts.every6Months),
  (Frequency.yearly, texts.everyYear),
  (Frequency.once, texts.onlyOnce),
];

String frequencyTitle(Texts texts, Frequency frequency) =>
    frequencies(texts).where((item) => item.$1 == frequency).firstOrNull?.$2 ?? '';

/// Such as "Due tomorrow" or "2 days late".
String dueText(Texts texts, Day due) {
  final days = Day.today().daysUntil(due);
  return switch (days) {
    -1 => texts.dayLate,
    < 0 => texts.daysLate('${-days}'),
    0 => texts.dueToday,
    1 => texts.dueTomorrow,
    <= 14 => texts.dueInDays('$days'),
    _ => texts.dueOn(due.full(texts.localeName)),
  };
}

extension BillWays on Bill {
  /// Moves money to an account of the same person, instead of spending it.
  bool get isMove => kind == BillKind.sip || kind == BillKind.card;

  bool get isIncome => kind == BillKind.income;

  Day? get due => nextDue == null ? null : Day(nextDue!);

  String way(Texts texts) =>
      isMove ? texts.fromToAccount(account, target) : '${categoryTitle(texts, target)}, $account';
}
