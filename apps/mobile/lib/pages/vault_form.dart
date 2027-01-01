import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/vault_look.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, CardType, VaultFields, VaultFieldsInput, VaultInput, VaultItem, VaultKind;

/// Saves a card or the bank details of an account, or changes them.
class VaultForm extends ConsumerStatefulWidget {
  const VaultForm({required this.kind, this.item, this.fields, this.accountId, this.accountName, super.key});

  final VaultKind kind;

  /// What is changed, with everything in it. Empty for a new one.
  final VaultItem? item;
  final VaultFields? fields;

  /// Where a new one belongs.
  final String? accountId;
  final String? accountName;

  @override
  ConsumerState<VaultForm> createState() => _VaultFormState();
}

class _VaultFormState extends ConsumerState<VaultForm> with Sending {
  late final bool _isCard = widget.kind == VaultKind.card;
  late final _label = TextEditingController(text: widget.item?.label ?? widget.accountName);
  late final _typed = {
    for (final field in _isCard ? cardFields : accountFields)
      field: TextEditingController(text: widget.fields?.valueOf(field)),
  };
  late CardType _type = widget.item?.cardType ?? CardType.debit;
  late String? _accountId = widget.item?.accountId ?? widget.accountId;

  @override
  void dispose() {
    _label.dispose();
    for (final controller in _typed.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _save(Texts texts) => sendAndClose(() {
    final label = _label.text.trim();
    if (label.isEmpty) throw FormProblem(texts.nameMissing);
    String? read(VaultField field) {
      final text = _typed[field]?.text.trim() ?? '';
      return text.isEmpty ? null : text;
    }

    final item = VaultInput(
      kind: widget.kind.toJson(),
      label: label,
      accountId: _accountId,
      cardType: _isCard ? _type : null,
      fields: VaultFieldsInput(
        number: read(VaultField.number),
        expiry: read(VaultField.expiry),
        accountNumber: read(VaultField.accountNumber),
        ifsc: read(VaultField.ifsc),
        branch: read(VaultField.branch),
        customerId: read(VaultField.customerId),
        upiId: read(VaultField.upiId),
        holderName: read(VaultField.holderName),
        phone: read(VaultField.phone),
        nominee: read(VaultField.nominee),
        note: read(VaultField.note),
      ),
    );
    return ref
        .read(changesProvider)
        .vault((service) => widget.item == null ? service.add(item) : service.update(widget.item!.id, item));
  });

  Widget _field(Texts texts, VaultField field) => WordField(
    key: Key(field.name),
    label: switch (field) {
      VaultField.holderName => _isCard ? texts.nameOnCard : texts.nameOnAccount,
      _ => vaultFieldLabel(texts, field),
    },
    controller: _typed[field]!,
    isPrivate: true,
    maxLength: field == VaultField.note ? 500 : 120,
    example: switch (field) {
      VaultField.number => '1234 5678 9012 3456',
      VaultField.expiry => '08/29',
      VaultField.ifsc => 'HDFC0001234',
      VaultField.upiId => 'name@bank',
      _ => null,
    },
    keyboard: switch (field) {
      VaultField.number || VaultField.accountNumber => TextInputType.number,
      // The pad for numbers has no slash on an iPhone.
      VaultField.expiry => TextInputType.datetime,
      VaultField.phone => TextInputType.phone,
      _ => TextInputType.text,
    },
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final linkable = [
      for (final account in ref.watch(accountsProvider).value ?? const <Account>[])
        if (account.holds != AccountHolds.split &&
            account.kind != AccountKind.investment &&
            account.kind != AccountKind.loan)
          account,
    ];
    return FormPage(
      title: widget.item?.label ?? (_isCard ? texts.addCard : texts.bankDetailsOf(widget.accountName ?? '')),
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        if (_isCard)
          ChoicePills<CardType>(
            title: texts.whichKind,
            options: [
              for (final type in [CardType.debit, CardType.credit, CardType.prepaid])
                (type, cardTypeLabel(texts, type)),
            ],
            chosen: _type,
            onChosen: (type) => setState(() => _type = type),
          )
        else if (widget.item == null)
          Text(texts.bankDetailsText),
        TextField(
          key: const Key('label'),
          controller: _label,
          maxLength: 80,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(hintText: _isCard ? texts.nameItCard : texts.nameItAccount, counterText: ''),
          onChanged: (_) => clearFailure(),
        ),
        for (final field in _typed.keys)
          if (field != VaultField.note) _field(texts, field),
        if (_isCard)
          OptionTile<String?>(
            icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
            label: _type == CardType.credit ? texts.whichCardAccount : texts.whichAccountUses,
            chosen: _accountId,
            options: [(null, texts.notLinked), for (final account in linkable) (account.id, account.name)],
            onChosen: (id) => setState(() => _accountId = id),
          ),
        _field(texts, VaultField.note),
        Text(_isCard ? texts.noCvv : texts.noPins, style: context.styles.bodySmall),
      ],
    );
  }
}
