import 'dart:math';

import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler_api/api.dart'
    show AccountHolds, AccountKind, AssetKind, HoldingEntryType, HoldingKind, LoanPaymentKind;

/// What is asked about something of this kind, next to its words and picture.
typedef AssetAsks = ({
  /// Fits most people, so it is filled in. Empty where there are usually several.
  String name,
  String example,
  bool canMature,
  bool hasRate,

  /// What goes in, or out, every month.
  String? monthly,

  /// Who it is with.
  String? provider,
});

/// The same words and picture as for the account it is in.
AccountLook assetLook(Texts texts, AssetKind kind) =>
    lookOfKind(texts, AccountKind.other, AccountHolds.fromJson(kind.toJson()));

AccountLook holdingLook(Texts texts, HoldingKind kind) => kind == HoldingKind.stock
    ? (label: texts.stockOrEtf, icon: LucideIcons.chartCandlestick, tint: 3)
    : (label: texts.mutualFund, icon: LucideIcons.trendingUp, tint: 1);

/// The same as in apps/web/src/pages/asset-parts.tsx.
AssetAsks assetAsks(Texts texts, AssetKind kind) {
  AssetAsks asks({
    String name = '',
    String? example,
    bool canMature = false,
    bool hasRate = false,
    String? monthly,
    String? provider,
  }) => (
    name: name,
    example: example ?? texts.callIt,
    canMature: canMature,
    hasRate: hasRate,
    monthly: monthly,
    provider: provider,
  );
  AssetAsks loan(String example) =>
      asks(example: example, hasRate: true, monthly: texts.emiMonthly, provider: texts.provLender);
  return switch (kind) {
    AssetKind.fd => asks(example: texts.exFd, canMature: true, hasRate: true, provider: texts.provBank),
    AssetKind.rd => asks(
      example: texts.exRd,
      canMature: true,
      hasRate: true,
      monthly: texts.payInMonthly,
      provider: texts.provBank,
    ),
    AssetKind.bonds => asks(example: texts.exBonds, canMature: true, hasRate: true),
    AssetKind.insurance => asks(example: texts.exInsurance, canMature: true, provider: texts.provInsurer),
    AssetKind.ppf => asks(name: 'PPF', canMature: true, hasRate: true),
    AssetKind.epf => asks(name: 'EPF', provider: texts.provEmployer),
    AssetKind.nps => asks(name: 'NPS'),
    AssetKind.property => asks(example: texts.exProperty),
    AssetKind.gold => asks(name: texts.worthGold),
    AssetKind.vehicle => asks(example: texts.exVehicle),
    AssetKind.foreign => asks(name: texts.kindForeign, provider: texts.provBroker),
    AssetKind.crypto => asks(name: texts.kindCrypto, provider: texts.provWallet),
    AssetKind.lent => asks(example: texts.exLent, canMature: true),
    AssetKind.homeLoan => loan(texts.exHomeLoan),
    AssetKind.carLoan => loan(texts.exCarLoan),
    AssetKind.personalLoan => loan(texts.exPersonalLoan),
    AssetKind.educationLoan => loan(texts.exEducationLoan),
    AssetKind.goldLoan => loan(texts.exGoldLoan),
    AssetKind.otherLoan => loan(texts.exOtherLoan),
    _ => asks(example: texts.exOther, canMature: true),
  };
}

const loanKinds = [
  AssetKind.homeLoan,
  AssetKind.carLoan,
  AssetKind.personalLoan,
  AssetKind.educationLoan,
  AssetKind.goldLoan,
  AssetKind.otherLoan,
];

/// How the choices are laid out when adding something.
List<(String, List<AssetKind>)> ownedKinds(Texts texts) => [
  (
    texts.groupSafe,
    [AssetKind.fd, AssetKind.rd, AssetKind.bonds, AssetKind.ppf, AssetKind.epf, AssetKind.nps, AssetKind.insurance],
  ),
  (texts.groupOwn, [AssetKind.property, AssetKind.gold, AssetKind.vehicle]),
  (texts.worthOther, [AssetKind.foreign, AssetKind.crypto, AssetKind.lent, AssetKind.other]),
];

extension Loans on AssetKind {
  bool get isLoan => loanKinds.contains(this);
}

/// For the middle of a sentence. PPF and US stocks keep their capitals, and German keeps all of them.
String kindInText(Texts texts, AssetKind kind) {
  final label = assetLook(texts, kind).label;
  if (texts.localeName == 'de' || !RegExp(r'^\p{Lu}\p{Ll}', unicode: true).hasMatch(label)) return label;
  return label.replaceFirst(label[0], label[0].toLowerCase());
}

String paymentLabel(Texts texts, LoanPaymentKind kind) => kind == LoanPaymentKind.emi ? 'EMI' : texts.prepayment;

/// What happened to a fund or stock.
String tradeLabel(Texts texts, HoldingEntryType type) => switch (type) {
  HoldingEntryType.opening => texts.typeOpening,
  HoldingEntryType.buy => texts.tradeBought,
  HoldingEntryType.sip => 'SIP',
  HoldingEntryType.switchIn => texts.typeSwitchedIn,
  HoldingEntryType.reinvest => texts.typeReinvested,
  HoldingEntryType.bonus => texts.typeBonus,
  HoldingEntryType.split => texts.tradeSplit,
  HoldingEntryType.sell => texts.tradeSold,
  HoldingEntryType.switchOut => texts.typeSwitchedOut,
  HoldingEntryType.reversal => texts.typeReversed,
  HoldingEntryType.payout => texts.typePayout,
  _ => texts.typeCharge,
};

/// Such as "2 years and 3 months". Empty for less than a month.
String describeMonths(Texts texts, int months) {
  final (years, rest) = (months ~/ 12, months % 12);
  return [
    if (years > 0) years == 1 ? texts.oneYear : texts.manyYears('$years'),
    if (rest > 0) rest == 1 ? texts.oneMonth : texts.manyMonths('$rest'),
  ].join(' ${texts.andWord} ');
}

/// These are estimates, and paise would make them look exact.
int whole(int amount) => (amount / 100).round() * 100;

/// A rate in hundredths of a percent, such as 8.5%.
String rateText(int rate) => '${typedRate(rate)}%';

/// The same as someone would type it.
String typedRate(int rate) => fineText(rate * 100);

/// What a year brought, in percent, with a sign.
String returnText(num percent) => '${percent < 0 ? minus : '+'}${percent.abs().toStringAsFixed(1)}%';

/// A price or a number of shares, in ten-thousandths. With as many decimals as it has, but at least [least].
String fineText(int value, {int least = 0}) {
  final digits = '${value.abs()}'.padLeft(5, '0');
  var fraction = digits.substring(digits.length - 4);
  while (fraction.length > least && fraction.endsWith('0')) {
    fraction = fraction.substring(0, fraction.length - 1);
  }
  final whole = groupDigits(digits.substring(0, digits.length - 4));
  return fraction.isEmpty ? whole : '$whole.$fraction';
}

/// What money grows to, with the same amount added at the start of each month. One value for now and after each year.
List<int> grow(int start, int monthly, double yearlyPercent, int years) {
  final rate = pow(1 + yearlyPercent / 100, 1 / 12) - 1;
  var value = start.toDouble();
  return [
    start,
    for (var year = 1; year <= years; year++)
      () {
        for (var month = 0; month < 12; month++) {
          value = (value + monthly) * (1 + rate);
        }
        return value.round();
      }(),
  ];
}
