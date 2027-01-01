import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountKind, ForeignAmount, LockInput;

/// Compares the app with a statement. Once both agree, that balance is locked.
class CheckForm extends ConsumerStatefulWidget {
  const CheckForm(this.account, {super.key});

  final Account account;

  @override
  ConsumerState<CheckForm> createState() => _CheckFormState();
}

class _CheckFormState extends ConsumerState<CheckForm> with Sending {
  /// Today is not over, and later payments of a locked day would be refused.
  Day _day = Day.today().plus(-1);
  String _typed = '';

  Account get _account => widget.account;

  Future<void> _unlock(Texts texts) async {
    final isSure = await confirm(context, title: texts.unlockAsk(_account.name), action: texts.unlock);
    if (isSure) await sendAndClose(() => ref.read(changesProvider).money((service) => service.unlock(_account.id)));
  }

  void _lookThrough() {
    Navigator.of(context).popUntil((route) => route.isFirst);
    final locked = _account.lockedUntil;
    ref
        .read(homeTabProvider.notifier)
        .openTransactions(
          TransactionFilter(accounts: {_account.id}, period: (from: locked == null ? null : Day(locked), to: _day)),
        );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final locked = _account.lockedUntil;
    final (:currency, :decimals) = moneyOf(_account);
    final isCard = _account.kind == AccountKind.card;
    final asked = balanceOnProvider((accountId: _account.id, day: _day));
    final app = ref.watch(asked);
    final typed = parseMoney(_typed, decimals: decimals);
    // A card statement says what is owed as a plain number.
    final bank = typed == null ? null : (isCard ? -typed : typed);
    final balance = app.value;
    final difference = bank == null || balance == null ? null : bank - balance;
    return FormPage(
      title: texts.checkBank,
      action: texts.lockUpTo,
      isBusy: isBusy,
      failure: failure ?? (app.isLoading ? null : app.error),
      onSave: difference == 0
          ? () => sendAndClose(
              () => ref
                  .read(changesProvider)
                  .money((service) => service.lock(_account.id, LockInput(date: _day, balance: bank!))),
            )
          : null,
      children: [
        Text(locked == null ? texts.compareText : texts.agreedOn(dayText(texts, locked))),
        if (locked != null)
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              icon: const Icon(LucideIcons.lockOpen, size: 16),
              onPressed: isBusy ? null : () => _unlock(texts),
              label: Text(texts.unlock),
            ),
          ),
        DayTile(
          label: texts.lastDayStatement,
          day: _day,
          last: Day.today(),
          onChosen: (day) => setState(() => _day = day),
        ),
        const SizedBox.shrink(),
        BigAmount(
          label: isCard ? texts.owedOnIt : texts.balance,
          text: _typed,
          currency: currency,
          decimals: decimals,
          onChanged: (text) => setState(() => _typed = text),
        ),
        if (difference != null)
          _Result(
            balance: balance!,
            difference: difference,
            currency: currency,
            decimals: decimals,
            onLook: _lookThrough,
          ),
      ],
    );
  }
}

class _Result extends StatelessWidget {
  const _Result({
    required this.balance,
    required this.difference,
    required this.currency,
    required this.decimals,
    required this.onLook,
  });

  final int balance;
  final int difference;
  final String currency;
  final int decimals;
  final VoidCallback onLook;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final agrees = difference == 0;
    String show(int value) => Amount.textOf(
      value,
      foreign: currency == rupee ? null : ForeignAmount(currency: currency, decimals: decimals, amount: value),
      format: AmountFormat.total,
    );
    return Semantics(
      liveRegion: true,
      child: Panel(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            Icon(
              agrees ? LucideIcons.circleCheck : LucideIcons.triangleAlert,
              size: 18,
              color: agrees ? context.colors.gain : context.colors.due,
            ),
            Expanded(
              child: agrees
                  ? Text(texts.bothAgree)
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // What was typed stands next to it, so these amounts show even when others are hidden.
                        Text(
                          texts.appHas(show(balance)) +
                              texts
                                  .soDiffers(
                                    show(difference.abs()),
                                    difference > 0 ? texts.tooLittle : texts.tooMuch,
                                    '',
                                  )
                                  .trimRight(),
                        ),
                        TextButton(onPressed: onLook, child: Text(texts.lookThrough)),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

/// No bank says what is in a wallet, so its owner does.
class CashForm extends ConsumerStatefulWidget {
  const CashForm(this.account, {super.key});

  final Account account;

  @override
  ConsumerState<CashForm> createState() => _CashFormState();
}

class _CashFormState extends ConsumerState<CashForm> with Sending {
  String _typed = '';

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.countCash,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final balance = parseMoney(_typed) ?? (throw FormProblem(texts.cashInvalid));
        return ref.read(changesProvider).money((service) => service.setCash(widget.account.id, balance));
      }),
      children: [
        const SizedBox.shrink(),
        BigAmount(
          label: texts.walletNow,
          text: _typed,
          onChanged: (text) {
            _typed = text;
            clearFailure();
          },
        ),
        Text(texts.cashHint, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Bank messages name an account by its last digits only.
class EndingsForm extends ConsumerStatefulWidget {
  const EndingsForm(this.account, {super.key});

  final Account account;

  @override
  ConsumerState<EndingsForm> createState() => _EndingsFormState();
}

class _EndingsFormState extends ConsumerState<EndingsForm> with Sending {
  late final _typed = TextEditingController(text: widget.account.endings.join(', '));

  @override
  void dispose() {
    _typed.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.bankMessages,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final endings = _typed.text.split(RegExp(r'[\s,]+')).where((part) => part.isNotEmpty).toList();
        if (endings.any((ending) => !RegExp(r'^\d{3,4}$').hasMatch(ending))) throw FormProblem(texts.endingsInvalid);
        return ref.read(changesProvider).money((service) => service.setEndings(widget.account.id, endings));
      }),
      children: [
        WordField(
          key: const Key('endings'),
          label: texts.lastDigits,
          controller: _typed,
          example: '1234',
          hint: texts.endingsHint,
          isPrivate: true,
        ),
      ],
    );
  }
}
