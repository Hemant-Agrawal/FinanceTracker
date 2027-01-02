import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountInput, AccountKind, CurrencyCode, NewAccountKind, RateInput;

/// For a page that has nothing to show before there is an account.
class StartWithAccount extends ConsumerWidget {
  const StartWithAccount({this.icon = LucideIcons.landmark, this.title, super.key});

  final IconData icon;

  /// Empty for the usual words.
  final String? title;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final canAdd = editableSpaces(ref).isNotEmpty;
    return Message(
      icon: icon,
      title: title ?? texts.startWithAccount,
      text: canAdd ? texts.whereMoneyText : texts.accountsViewer,
      action: canAdd
          ? FilledButton(onPressed: () => openForm<void>(context, const AccountForm()), child: Text(texts.addAccount))
          : null,
    );
  }
}

/// Loans are added with their details, under Loans.
const _kinds = [
  (NewAccountKind.bank, AccountKind.bank),
  (NewAccountKind.cash, AccountKind.cash),
  (NewAccountKind.card, AccountKind.card),
  (NewAccountKind.investment, AccountKind.investment),
  (NewAccountKind.other, AccountKind.other),
];

/// Adds an account with what is in it today.
class AccountForm extends ConsumerStatefulWidget {
  const AccountForm({super.key});

  @override
  ConsumerState<AccountForm> createState() => _AccountFormState();
}

class _AccountFormState extends ConsumerState<AccountForm> with Sending {
  final _name = TextEditingController();
  final _holder = TextEditingController();
  late final _spaces = editableSpaces(ref);
  late String _spaceId = _spaces.first.id;
  NewAccountKind _kind = NewAccountKind.bank;
  String _amount = '';
  String _chosenCurrency = rupee;
  String _rate = '';

  /// What investments are worth is worked out in rupees.
  String get _currency => _kind == NewAccountKind.investment ? rupee : _chosenCurrency;

  @override
  void dispose() {
    _name.dispose();
    _holder.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts, int decimals) => sendAndClose(() {
    final name = _name.text.trim();
    final holder = _holder.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    final amount =
        parseMoney(_amount.trim().isEmpty ? '0' : _amount, decimals: decimals) ??
        (throw FormProblem(texts.balanceInvalid));
    final currency = _currency;
    final rate = currency == rupee
        ? null
        : parseExchangeRate(_rate) ?? (throw FormProblem(texts.rateInvalid(currencyName(texts, currency))));
    return ref
        .read(changesProvider)
        .money(
          (service) => service.addAccount(
            AccountInput(
              spaceId: _spaceId,
              name: name,
              kind: _kind,
              holder: holder.isEmpty ? null : holder,
              currency: CurrencyCode.values.firstWhere((code) => code.toJson() == currency),
              rate: rate,
              // People type what they owe on a card as a plain number.
              openingBalance: _kind == NewAccountKind.card ? -amount : amount,
              date: Day.today(),
            ),
          ),
        );
  });

  String _hint(Texts texts) => switch (_kind) {
    NewAccountKind.bank => texts.nameBank,
    NewAccountKind.cash => texts.nameCash,
    NewAccountKind.card => texts.nameCard,
    NewAccountKind.investment => texts.nameInvestment,
    _ => texts.nameOther,
  };

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final currencies = ref.watch(currenciesProvider).value ?? const [];
    final currency = _currency;
    final known = currencies.where((item) => item.code == currency).firstOrNull;
    final decimals = known?.decimals ?? 2;
    final hasInvestments = ref.watch(signedInProvider).me.features['investments'] ?? false;
    return FormPage(
      title: texts.addAccount,
      action: texts.addAccount,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts, decimals),
      children: [
        Pills(
          title: texts.whatIsIt,
          children: [
            for (final (kind, look) in _kinds)
              if (!hasInvestments || kind != NewAccountKind.investment)
                FilterPill(
                  icon: lookOfKind(texts, look, null).icon,
                  label: lookOfKind(texts, look, null).label,
                  isOn: kind == _kind,
                  onTap: () => setState(() => _kind = kind),
                ),
          ],
        ),
        if (hasInvestments) Text(texts.investmentsNoAccount, style: context.styles.bodySmall),
        TextField(
          key: const Key('name'),
          controller: _name,
          maxLength: 80,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(hintText: _hint(texts), counterText: ''),
          onChanged: (_) => clearFailure(),
        ),
        const SizedBox.shrink(),
        BigAmount(
          label: _kind == NewAccountKind.card ? texts.owedToday : texts.inItToday,
          text: _amount,
          currency: currency,
          decimals: decimals,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        if (_kind != NewAccountKind.investment && currencies.isNotEmpty)
          OptionTile<String>(
            icon: const IconTile(icon: LucideIcons.coins, tint: 2),
            label: texts.currencyLabel,
            chosen: currency,
            options: [
              (rupee, texts.indianRupees),
              for (final item in currencies) (item.code, '${currencyName(texts, item.code)} (${item.code})'),
            ],
            onChosen: (code) => setState(() {
              _chosenCurrency = code;
              final daily = currencies.where((item) => item.code == code).firstOrNull?.daily;
              _rate = daily == null ? '' : typedExchangeRate(daily.rate);
            }),
          ),
        if (currency != rupee)
          RateField(
            key: Key('rate $currency'),
            currency: currency,
            text: _rate,
            hint: texts.rateUse,
            onChanged: (text) {
              _rate = text;
              clearFailure();
            },
          ),
        if (_spaces.length > 1) ...[
          SpaceTile(
            label: texts.space,
            spaces: _spaces,
            chosen: _spaceId,
            onChosen: (id) => setState(() => _spaceId = id),
          ),
          Text(texts.spaceShared, style: context.styles.bodySmall),
        ],
        WordField(label: texts.holder, controller: _holder, hint: texts.holderAccount),
      ],
    );
  }
}

/// How many rupees one unit of another currency is.
class RateField extends StatelessWidget {
  const RateField({required this.currency, required this.text, required this.hint, required this.onChanged, super.key});

  final String currency;
  final String text;
  final String hint;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return NumberField(
      key: const Key('rate'),
      label: texts.rupeesFor(currencyName(texts, currency)),
      text: text,
      decimals: 6,
      sign: '₹',
      hint: Text(hint, style: context.styles.bodySmall),
      onChanged: onChanged,
    );
  }
}

/// Changes what money in another currency is worth from today.
class RateForm extends ConsumerStatefulWidget {
  const RateForm(this.account, {super.key});

  final Account account;

  @override
  ConsumerState<RateForm> createState() => _RateFormState();
}

class _RateFormState extends ConsumerState<RateForm> with Sending {
  late String _rate = typedExchangeRate(widget.account.foreign!.rate);

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.changeRate,
      action: texts.saveRate,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final rate = parseExchangeRate(_rate) ?? (throw FormProblem(texts.rateAboveZero));
        return ref
            .read(changesProvider)
            .money((service) => service.setRate(widget.account.id, RateInput(rate: rate, date: Day.today())));
      }),
      children: [
        RateField(
          currency: widget.account.foreign!.currency,
          text: _rate,
          hint: texts.rateHint,
          onChanged: (text) {
            _rate = text;
            clearFailure();
          },
        ),
      ],
    );
  }
}
