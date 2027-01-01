import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, Bill, PaymentInput;

/// Opens the form for the next payment of a bill, from a page that only knows its id.
Future<void> payBillOf(BuildContext context, String billId) async {
  final texts = Texts.of(context);
  final messenger = ScaffoldMessenger.of(context);
  // Kept until the answer is there, because no page may be watching the bills.
  final bills = ProviderScope.containerOf(context).listen(billsProvider.future, (_, _) {});
  try {
    final bill = (await bills.read()).where((bill) => bill.id == billId && bill.nextDue != null).firstOrNull;
    if (bill != null && context.mounted) await openForm<void>(context, PayPage(bill));
  } on Exception catch (failure) {
    messenger.showSnackBar(SnackBar(content: Text(failureText(texts, failure))));
  } finally {
    bills.close();
  }
}

/// Writes down that a bill was paid, or that income came.
class PayPage extends ConsumerStatefulWidget {
  const PayPage(this.bill, {super.key});

  final Bill bill;

  @override
  ConsumerState<PayPage> createState() => _PayPageState();
}

class _PayPageState extends ConsumerState<PayPage> with Sending {
  /// The day it was opened for. News from the server must not switch it to the next month.
  late final Day _due = widget.bill.due!;
  late String _amount = typedMoney(widget.bill.amount);
  Day _day = Day.today();
  late String _accountId = widget.bill.accountId;

  Future<void> _send(Texts texts, PaymentInput Function() read) async {
    final bill = widget.bill;
    final changes = ref.read(changesProvider);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    final isSent = await send(() {
      final payment = read();
      return changes.planning((service) => service.payBill(bill.id, payment));
    });
    if (!isSent || !mounted) return;
    navigator.pop();
    showUndo(
      messenger,
      changes,
      texts,
      texts.markedAs(bill.name, bill.isIncome ? texts.receivedWord : texts.paidWord),
      (service) => service.undoPayment(bill.id, _due),
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final bill = widget.bill;
    final accounts = ref.watch(accountsProvider);
    final matches = ref.watch(billMatchesProvider(bill.id)).value ?? const [];
    final choices = [
      for (final account in accounts.value ?? const <Account>[])
        if (account.spaceId == bill.spaceId && account.id != bill.targetId && account.foreign == null) account,
    ];
    final account = choices.where((account) => account.id == _accountId).firstOrNull ?? choices.firstOrNull;
    return FormPage(
      title: texts.payTitle(bill.name),
      action: bill.isIncome ? texts.markReceived : texts.markPaid,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: account == null
          ? null
          : () => _send(texts, () {
              final amount = parseMoney(_amount) ?? 0;
              if (amount <= 0) throw FormProblem(texts.amountInvalid);
              return PaymentInput(dueDate: _due, amount: amount, date: _day, accountId: account.id);
            }),
      children: [
        Text(
          texts.payNote(_due.full(texts.localeName)),
          style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
        ),
        if (matches.isNotEmpty)
          Section(
            title: texts.isItOne,
            children: [
              for (final match in matches)
                Padding(
                  padding: const EdgeInsets.fromLTRB(Sizes.side, 8, 8, 8),
                  child: WithEnd(
                    end: TextButton(
                      onPressed: isBusy
                          ? null
                          : () => _send(texts, () => PaymentInput(dueDate: _due, transactionId: match.id)),
                      child: Text(texts.useThis),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(match.description, style: context.styles.titleSmall),
                        AmountText(
                          (show) => '${Day(match.date).full(texts.localeName)}, ${show(match.amount.abs())}',
                          style: context.styles.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        const SizedBox.shrink(),
        BigAmount(
          label: texts.amount,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        DayTile(
          label: bill.isIncome ? texts.receivedOn : texts.paidOn,
          day: _day,
          onChosen: (day) => setState(() => _day = day),
        ),
        if (account != null)
          AccountTile(
            label: bill.isIncome ? texts.into : texts.paidFrom,
            account: account,
            accounts: choices,
            onChosen: (id) => setState(() => _accountId = id),
          ),
      ],
    );
  }
}
