import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountKind, PurchaseCheck, PurchaseInput;

/// Tries out a purchase against everything that is planned. Nothing is written down.
class AffordPage extends ConsumerStatefulWidget {
  const AffordPage({super.key});

  @override
  ConsumerState<AffordPage> createState() => _AffordPageState();
}

class _AffordPageState extends ConsumerState<AffordPage> with Sending {
  String _amount = '';
  Day _day = Day.today();
  int _months = 1;
  String? _accountId;

  Future<void> _check(Texts texts, String accountId) async {
    PurchaseCheck? answer;
    final isAnswered = await send(() async {
      final amount = parseMoney(_amount) ?? 0;
      if (amount <= 0) throw FormProblem(texts.amountInvalid);
      FocusScope.of(context).unfocus();
      final purchase = PurchaseInput(
        accountId: accountId,
        amount: amount,
        date: _day,
        months: _months,
        today: Day.today(),
      );
      answer = await ref.read(planningServiceProvider).checkPurchase(purchase);
    });
    if (isAnswered && mounted) await openSheet(context, _Answer(answer!));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final accounts = ref.watch(accountsProvider);
    final usable = [
      for (final account in accounts.value ?? const <Account>[])
        if ((account.kind == AccountKind.bank || account.kind == AccountKind.cash) &&
            account.foreign == null &&
            account.holds == null)
          account,
    ];
    final account = usable.where((account) => account.id == _accountId).firstOrNull ?? usable.firstOrNull;
    return FormPage(
      title: texts.afford,
      action: texts.checkPurchase,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: account == null ? null : () => _check(texts, account.id),
      children: [
        const SizedBox.shrink(),
        BigAmount(
          label: texts.amount,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        DayTile(label: texts.date, day: _day, onChosen: (day) => setState(() => _day = day)),
        OptionTile(
          icon: const IconTile(icon: LucideIcons.repeat, tint: 5),
          label: texts.paidAction,
          chosen: _months,
          options: [
            (1, texts.allAtOnce),
            for (final count in [3, 6, 9, 12]) (count, texts.countMonths('$count')),
          ],
          onChosen: (months) => setState(() => _months = months),
        ),
        if (account != null)
          AccountTile(
            label: texts.paidFrom,
            account: account,
            accounts: usable,
            onChosen: (id) => setState(() => _accountId = id),
          ),
        Text(texts.affordHint, style: context.styles.bodySmall),
      ],
    );
  }
}

class _Answer extends StatelessWidget {
  const _Answer(this.answer);

  final PurchaseCheck answer;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final PurchaseCheck(:fits, :account, :before, :after, :fitsFrom) = answer;
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    final day = Day(after.date).full(texts.localeName);
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            Icon(
              fits ? LucideIcons.circleCheck : LucideIcons.circleX,
              size: 20,
              color: fits ? context.colors.gain : context.colors.loss,
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 4,
                children: [
                  Text(
                    fits
                        ? texts.fits
                        : fitsFrom == null
                        ? texts.fitsNot
                        : texts.fitsLater(Day(fitsFrom).full(texts.localeName)),
                    style: context.styles.titleSmall,
                  ),
                  AmountText(
                    (show) => after.balance < 0
                        ? texts.wouldBeShort(account, show(-after.balance), day)
                        : texts.wouldHave(account, show(after.balance), day),
                    style: muted,
                  ),
                  if (before.balance < 0) AmountText((show) => texts.shortAnyway(show(-before.balance)), style: muted),
                  Text(texts.lookedUntil(Day(answer.until).full(texts.localeName)), style: context.styles.bodySmall),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
