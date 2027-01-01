import 'package:flutter/widgets.dart' show IconData;
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart' show CardGoalKind, CardGoalPeriod;

typedef CardGoalLook = ({String label, String example, IconData icon, int tint});

/// What a bank gives once enough was spent. The same words and pictures as in the browser.
CardGoalLook cardGoalLook(Texts texts, CardGoalKind kind) => switch (kind) {
  CardGoalKind.fee => (label: texts.goalFee, example: '', icon: LucideIcons.badgeIndianRupee, tint: 2),
  CardGoalKind.lounge => (label: texts.goalLounge, example: texts.goalLoungeEx, icon: LucideIcons.armchair, tint: 5),
  CardGoalKind.bonus => (label: texts.goalBonus, example: texts.goalBonusEx, icon: LucideIcons.sparkles, tint: 3),
  _ => (label: texts.goalOther, example: texts.goalOtherEx, icon: LucideIcons.gift, tint: 4),
};

const cardGoalKinds = [CardGoalKind.fee, CardGoalKind.lounge, CardGoalKind.bonus, CardGoalKind.other];

List<(CardGoalPeriod, String)> cardGoalPeriods(Texts texts) => [
  (CardGoalPeriod.month, texts.inAMonth),
  (CardGoalPeriod.quarter, texts.inAQuarter),
  (CardGoalPeriod.year, texts.inACardYear),
];
