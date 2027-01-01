import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/bill_form.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Bill, BillKind;

/// SIPs and other payments into an account, and the day it pays out.
class Upcoming extends ConsumerWidget {
  const Upcoming({
    required this.accountId,
    required this.spaceId,
    required this.canAdd,
    this.monthly,
    this.maturesOn,
    this.maturityValue,
    super.key,
  });

  final String accountId;
  final String spaceId;
  final bool canAdd;

  /// What usually goes in each month.
  final int? monthly;
  final Day? maturesOn;
  final int? maturityValue;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final hasBills = ref.watch(signedInProvider).me.features['bills'] ?? false;
    final bills = [
      if (hasBills)
        for (final bill in ref.watch(billsProvider).value ?? const <Bill>[])
          if (bill.targetId == accountId && bill.due != null) bill,
    ]..sort((a, b) => a.due!.compareTo(b.due!));
    final matures = switch (maturesOn) {
      final day? when day.compareTo(Day.today()) >= 0 => day,
      _ => null,
    };
    if (!hasBills && matures == null) return const SizedBox.shrink();
    return Section(
      title: texts.comingUp,
      action: hasBills && canAdd
          ? TextButton(
              onPressed: () => openForm<void>(
                context,
                BillForm(
                  start: (kind: BillKind.sip, spaceId: spaceId, name: null, amount: monthly, targetId: accountId),
                ),
              ),
              child: Text(texts.addSip),
            )
          : null,
      children: [
        for (final bill in bills) BillRow(bill),
        if (matures != null)
          DatedRow(title: texts.matures, about: matures.full(texts.localeName), amount: maturityValue),
        if (bills.isEmpty && matures == null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
            child: Text(texts.noSip, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
          ),
      ],
    );
  }
}

/// A payment that comes. A tap opens it.
class BillRow extends StatelessWidget {
  const BillRow(this.bill, {super.key});

  final Bill bill;

  @override
  Widget build(BuildContext context) => DatedRow(
    title: bill.name,
    about: dueText(Texts.of(context), bill.due!),
    amount: bill.amount,
    onTap: () => openSheet(context, BillDetails(bill.id)),
  );
}
