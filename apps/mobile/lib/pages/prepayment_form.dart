import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/services/wealth_service.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/ids.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, EntryType, LoanItem, LoanPaymentKind, NewTransactionInput;

/// Money paid on top of the EMIs, with what it saves.
class PrepaymentForm extends ConsumerStatefulWidget {
  const PrepaymentForm(this.loan, {super.key});

  final LoanItem loan;

  @override
  ConsumerState<PrepaymentForm> createState() => _PrepaymentFormState();
}

class _PrepaymentFormState extends ConsumerState<PrepaymentForm> with Sending {
  /// Known before it is sent, so trying again after a lost answer adds it once.
  final _id = newId();
  String _amount = '';
  String? _fromId;
  Day _day = Day.today();

  /// A bank account of the same space first. Hardly anyone pays a loan by card.
  List<Account> _sources(List<Account> all) {
    int rank(Account account) =>
        (account.spaceId == widget.loan.spaceId ? 2 : 0) + (account.kind == AccountKind.bank ? 1 : 0);
    const kinds = {AccountKind.bank, AccountKind.cash, AccountKind.card, AccountKind.other};
    return [
      for (final account in all)
        if (account.canEdit &&
            kinds.contains(account.kind) &&
            account.foreign == null &&
            account.holds != AccountHolds.split)
          account,
    ]..sort((a, b) => rank(b) - rank(a));
  }

  Future<void> _save(Texts texts, Account? from) => sendAndClose(() {
    final loan = widget.loan;
    final amount = parseMoney(_amount) ?? 0;
    if (amount <= 0) throw FormProblem(texts.amountInvalid);
    if (amount > loan.owed) throw FormProblem(texts.moreThanOwed);
    if (from == null) throw FormProblem(texts.needSecondAccount);
    final entry = NewTransactionInput(
      id: _id,
      type: EntryType.transfer,
      accountId: from.id,
      toAccountId: loan.accountId,
      amount: amount,
      date: _day,
      description: texts.prepaymentOf(loan.name),
      loanPayment: LoanPaymentKind.prepayment,
    );
    return ref.read(changesProvider).money((service) => service.add(entry));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final loan = widget.loan;
    final accounts = ref.watch(accountsProvider);
    final sources = _sources(accounts.value ?? const []);
    final from = sources.where((account) => account.id == _fromId).firstOrNull ?? sources.firstOrNull;
    final once = parseMoney(_amount) ?? 0;
    return FormPage(
      title: texts.recordPrepayment,
      action: texts.save,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: accounts.hasValue ? () => _save(texts, from) : null,
      children: [
        const SizedBox.shrink(),
        BigAmount(
          label: texts.howMuchExtra,
          text: _amount,
          onChanged: (text) {
            setState(() => _amount = text);
            clearFailure();
          },
        ),
        DayTile(label: texts.date, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
        if (from != null)
          AccountTile(
            label: texts.from,
            account: from,
            accounts: sources,
            onChosen: (id) => setState(() => _fromId = id),
          ),
        if (loan.plan != null && once > 0 && once <= loan.owed)
          LiveAnswer(
            question: ExtraPayment(loanId: loan.accountId, once: once),
            providerOf: prepaymentProvider.call,
            builder: (context, answer) {
              final result = answer.result;
              if (result.saved <= 0) return const SizedBox.shrink();
              final time = describeMonths(texts, result.monthsSaved);
              return AmountText(
                (show) => texts.savesAbout(show(whole(result.saved)), time.isEmpty ? texts.lessThanMonth : time),
                style: context.styles.bodyMedium,
              );
            },
          ),
        if (_day.compareTo(loan.valueDate) <= 0)
          Text(texts.alreadyCounted(dayText(texts, loan.valueDate)), style: context.styles.bodySmall),
      ],
    );
  }
}
