import 'package:flutter/widgets.dart' show IconData;
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart';

typedef AccountLook = ({String label, IconData icon, int tint});

/// The words and picture of a kind of account. What it is used for says more than its kind. The same as in
/// apps/web/src/lib/account-look.ts.
AccountLook lookOf(Texts texts, Account account) => lookOfKind(texts, account.kind, account.holds);

AccountLook lookOfKind(Texts texts, AccountKind kind, AccountHolds? holds) => switch ((kind, holds)) {
  (_, AccountHolds.fund) => (label: texts.kindFunds, icon: LucideIcons.trendingUp, tint: 1),
  (_, AccountHolds.stock) => (label: texts.kindStocks, icon: LucideIcons.chartCandlestick, tint: 3),
  (_, AccountHolds.split) => (label: texts.splitting, icon: LucideIcons.split, tint: 5),
  (_, AccountHolds.fd) => (label: texts.kindFd, icon: LucideIcons.piggyBank, tint: 2),
  (_, AccountHolds.rd) => (label: texts.kindRd, icon: LucideIcons.calendarSync, tint: 2),
  (_, AccountHolds.bonds) => (label: texts.kindBonds, icon: LucideIcons.scrollText, tint: 0),
  (_, AccountHolds.insurance) => (label: texts.kindInsurance, icon: LucideIcons.shieldCheck, tint: 5),
  (_, AccountHolds.ppf) => (label: 'PPF', icon: LucideIcons.landmark, tint: 0),
  (_, AccountHolds.epf) => (label: 'EPF', icon: LucideIcons.briefcaseBusiness, tint: 5),
  (_, AccountHolds.nps) => (label: 'NPS', icon: LucideIcons.umbrella, tint: 3),
  (_, AccountHolds.property) => (label: texts.worthProperty, icon: LucideIcons.building2, tint: 2),
  (_, AccountHolds.gold) => (label: texts.worthGold, icon: LucideIcons.gem, tint: 4),
  (_, AccountHolds.vehicle) => (label: texts.kindVehicle, icon: LucideIcons.car, tint: 5),
  (_, AccountHolds.foreign) => (label: texts.kindForeign, icon: LucideIcons.globe, tint: 3),
  (_, AccountHolds.crypto) => (label: texts.kindCrypto, icon: LucideIcons.bitcoin, tint: 2),
  (_, AccountHolds.lent) => (label: texts.kindLent, icon: LucideIcons.handCoins, tint: 1),
  (_, AccountHolds.other) => (label: texts.kindOther, icon: LucideIcons.shapes, tint: 1),
  (_, AccountHolds.homeLoan) => (label: texts.kindHomeLoan, icon: LucideIcons.house, tint: 4),
  (_, AccountHolds.carLoan) => (label: texts.kindCarLoan, icon: LucideIcons.car, tint: 4),
  (_, AccountHolds.personalLoan) => (label: texts.kindPersonalLoan, icon: LucideIcons.banknote, tint: 4),
  (_, AccountHolds.educationLoan) => (label: texts.kindEducationLoan, icon: LucideIcons.graduationCap, tint: 4),
  (_, AccountHolds.goldLoan) => (label: texts.kindGoldLoan, icon: LucideIcons.gem, tint: 4),
  (_, AccountHolds.otherLoan) => (label: texts.kindOtherLoan, icon: LucideIcons.handCoins, tint: 4),
  (AccountKind.bank, _) => (label: texts.kindBank, icon: LucideIcons.landmark, tint: 0),
  (AccountKind.cash, _) => (label: texts.kindCash, icon: LucideIcons.banknote, tint: 1),
  (AccountKind.card, _) => (label: texts.kindCard, icon: LucideIcons.creditCard, tint: 4),
  (AccountKind.investment, _) => (label: texts.kindInvestment, icon: LucideIcons.trendingUp, tint: 3),
  (AccountKind.loan, _) => (label: texts.kindLoan, icon: LucideIcons.handCoins, tint: 4),
  _ => (label: texts.kindOther, icon: LucideIcons.wallet, tint: 5),
};
