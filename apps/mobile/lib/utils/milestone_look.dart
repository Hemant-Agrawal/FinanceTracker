import 'package:flutter/widgets.dart' show IconData;
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart' show Milestone, MilestoneKind;

typedef MilestoneLook = ({IconData icon, int tint});

MilestoneLook milestoneLook(MilestoneKind kind) => switch (kind) {
  MilestoneKind.home => (icon: LucideIcons.house, tint: 2),
  MilestoneKind.vehicle => (icon: LucideIcons.car, tint: 5),
  MilestoneKind.loan => (icon: LucideIcons.handCoins, tint: 1),
  MilestoneKind.prepayment => (icon: LucideIcons.banknote, tint: 1),
  MilestoneKind.worth => (icon: LucideIcons.trendingUp, tint: 1),
  MilestoneKind.cardFee => (icon: LucideIcons.creditCard, tint: 0),
  MilestoneKind.lounge => (icon: LucideIcons.armchair, tint: 0),
  MilestoneKind.cardGoal => (icon: LucideIcons.trophy, tint: 4),
  _ => (icon: LucideIcons.flag, tint: 3),
};

/// What was achieved, in a few words. The amount stays hidden when amounts are.
String milestoneText(Texts texts, Milestone item, String Function(int value) show) {
  final Milestone(:name, :detail) = item;
  final sum = show(item.amount ?? 0);
  return switch (item.kind) {
    MilestoneKind.home => texts.msHome(name),
    MilestoneKind.vehicle => texts.msVehicle(name),
    MilestoneKind.loan => texts.msLoan(name),
    MilestoneKind.prepayment => texts.msPrepaid(sum, name),
    MilestoneKind.goal => texts.msGoal(name),
    MilestoneKind.worth => texts.msWorth(sum),
    MilestoneKind.cardFee => texts.msFee(name),
    MilestoneKind.lounge => detail == null ? texts.msLounge(name) : texts.msUnlocked(name, detail),
    MilestoneKind.cardGoal => detail == null ? texts.msCardGoal(name) : texts.msUnlocked(name, detail),
    // A kind that only a newer server knows.
    _ => detail ?? name,
  };
}
