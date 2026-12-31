import 'package:flutter/widgets.dart' show IconData;
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart';

typedef AccountLook = ({String label, IconData icon, int tint});

/// The words and picture of a kind of account. What an investment holds says more than its kind.
AccountLook lookOf(Texts texts, Account account) => switch ((account.kind, account.holds)) {
  (_, AccountHolds.fund) => (label: texts.kindFunds, icon: LucideIcons.trendingUp, tint: 1),
  (_, AccountHolds.stock) => (label: texts.kindStocks, icon: LucideIcons.chartCandlestick, tint: 3),
  (AccountKind.bank, _) => (label: texts.kindBank, icon: LucideIcons.landmark, tint: 0),
  (AccountKind.cash, _) => (label: texts.kindCash, icon: LucideIcons.banknote, tint: 1),
  (AccountKind.card, _) => (label: texts.kindCard, icon: LucideIcons.creditCard, tint: 4),
  (AccountKind.investment, _) => (label: texts.kindInvestment, icon: LucideIcons.trendingUp, tint: 3),
  (AccountKind.loan, _) => (label: texts.kindLoan, icon: LucideIcons.handCoins, tint: 4),
  _ => (label: texts.kindOther, icon: LucideIcons.wallet, tint: 5),
};
