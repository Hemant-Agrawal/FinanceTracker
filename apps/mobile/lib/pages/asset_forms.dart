import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/file_recognising.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show
        Account,
        AccountHolds,
        AccountKind,
        Asset,
        AssetDetailsInput,
        AssetInput,
        AssetKind,
        AssetTarget,
        AssetValueInput,
        CloseInput,
        PayoutInput;

/// An amount that may be left empty. Zero is an amount too.
int? _optional(Texts texts, String typed) {
  if (typed.trim().isEmpty) return null;
  return parseMoney(typed) ?? (throw FormProblem(texts.amountsAsNumbers));
}

int _value(Texts texts, String typed) => parseMoney(typed) ?? (throw FormProblem(texts.amountsAsNumbers));

/// What is typed about a kind of investment or loan, next to its value.
class _Details {
  _Details([Asset? item])
    : monthly = item?.monthly == null ? '' : typedMoney(item!.monthly!),
      rate = item?.rate == null ? '' : typedRate(item!.rate!),
      maturityValue = item?.maturityValue == null ? '' : typedMoney(item!.maturityValue!),
      maturesOn = item?.maturesOn == null ? null : Day(item!.maturesOn!),
      provider = TextEditingController(text: item?.provider);

  String monthly;
  String rate;
  String maturityValue;
  Day? maturesOn;
  final TextEditingController provider;

  /// Only what fits the kind. What was typed for another one is left out.
  AssetDetailsInput read(Texts texts, AssetKind kind) {
    final asks = assetAsks(texts, kind);
    // A percentage has two decimals, like rupees, so 8.5 becomes 850.
    final rate = asks.hasRate && this.rate.trim().isNotEmpty ? parseMoney(this.rate) : null;
    if (asks.hasRate && this.rate.trim().isNotEmpty && (rate == null || rate > 10000)) {
      throw FormProblem(texts.interestAsNumber);
    }
    final provider = this.provider.text.trim();
    return AssetDetailsInput(
      kind: kind,
      maturesOn: asks.canMature ? maturesOn : null,
      maturityValue: asks.canMature ? _optional(texts, maturityValue) : null,
      monthly: asks.monthly == null ? null : _optional(texts, monthly),
      rate: rate,
      provider: asks.provider == null || provider.isEmpty ? null : provider,
    );
  }

  /// What is worth knowing about this kind, and nothing that does not fit it.
  List<Widget> fields(Texts texts, AssetKind kind, VoidCallback onDay) {
    final asks = assetAsks(texts, kind);
    return [
      if (asks.monthly case final label?)
        NumberField(
          key: const Key('monthly'),
          label: label,
          text: monthly,
          sign: '₹',
          onChanged: (text) => monthly = text,
        ),
      if (asks.hasRate)
        NumberField(
          key: const Key('rate'),
          label: texts.interestPercent,
          text: rate,
          example: '8.5',
          onChanged: (text) => rate = text,
        ),
      if (asks.canMature) ...[
        DayTile(
          label: kind == AssetKind.lent ? texts.dueBackOn : texts.maturesOn,
          day: maturesOn,
          onChosen: (day) {
            maturesOn = day;
            onDay();
          },
          onCleared: () {
            maturesOn = null;
            onDay();
          },
        ),
        NumberField(
          key: const Key('maturityValue'),
          label: texts.paysOut,
          text: maturityValue,
          sign: '₹',
          onChanged: (text) => maturityValue = text,
        ),
      ],
      if (asks.provider case final label?) WordField(label: label, controller: provider),
    ];
  }
}

/// A new [source] brings its own text.
Widget _investedField(BuildContext context, String text, Object? source, ValueChanged<String> onChanged) {
  final texts = Texts.of(context);
  final field = NumberField(
    key: const Key('invested'),
    label: texts.putInSoFar,
    text: text,
    sign: '₹',
    hint: Text(texts.putInHint, style: context.styles.bodySmall),
    onChanged: onChanged,
  );
  return KeyedSubtree(key: ObjectKey((source, 'invested')), child: field);
}

/// What a passbook says, and the file it is from.
typedef GivenPassbook = ({PhoneFile file, PassbookValue value});

/// For the forms that an EPF passbook or NPS statement can fill in. The file is kept once the value is saved.
mixin _FromPassbook<T extends ConsumerStatefulWidget> on ConsumerState<T>, Sending<T>, Recognising<T> {
  GivenPassbook? passbook;

  /// The value is saved, and only the file is not. Then the button tries that again, and adds nothing twice.
  String? _savedId;

  void fill(PassbookValue value);

  Future<void> _read(AssetKind kind) => send(() async {
    final texts = Texts.of(context);
    final file = await ref.read(phoneFilesProvider).choosePdf();
    if (file == null || !mounted) return;
    final found = await recognise(file, accounts: const <Account>[]);
    if (found == null || !mounted) return;
    if (holdingFiles.contains(found.kind)) throw FormProblem(texts.notPassbook);
    final value = await opener.passbook(file, password: found.password, kind: kind);
    if (mounted) setState(() => _take((file: file, value: value)));
  });

  void _take(GivenPassbook given) {
    passbook = given;
    fill(given.value);
  }

  /// Saves the value with [save], which answers with the account, and then keeps the file.
  Future<void> saveWithFile(Future<String> Function() save) async {
    final id = _savedId ?? await save();
    _savedId = id;
    if (passbook case final given?) {
      await ref.read(changesProvider).files((service) => service.keepStatement(given.file, accountId: id));
    }
  }

  List<Widget> passbookFields(BuildContext context, AssetKind kind) {
    if (!passbooks.containsValue(kind)) return const [];
    final texts = Texts.of(context);
    // Keeps the reader, and with it the file, while the form is open.
    ref.watch(statementOpenerProvider(texts.localeName));
    final given = passbook;
    return [
      if (given != null)
        Notice(texts.filledFor(given.value.day.full(texts.localeName)), isGood: true)
      else
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text(
                texts.keptOnSave(kind == AssetKind.epf ? texts.epfFromPdf : texts.npsFromPdf),
                style: context.styles.bodySmall,
              ),
              OutlinedButton.icon(
                onPressed: isBusy ? null : () => _read(kind),
                icon: const Icon(LucideIcons.fileUp, size: 16),
                label: Text(texts.readFromPdf),
              ),
            ],
          ),
        ),
    ];
  }
}

/// Adds something owned or a loan. Answers true once it is there.
class AddAssetForm extends ConsumerStatefulWidget {
  const AddAssetForm(this.kind, {this.given, super.key});

  final AssetKind kind;

  /// Already read from a file.
  final GivenPassbook? given;

  @override
  ConsumerState<AddAssetForm> createState() => _AddAssetFormState();
}

class _AddAssetFormState extends ConsumerState<AddAssetForm> with Sending, Recognising, _FromPassbook {
  late final _name = TextEditingController();
  final _holder = TextEditingController();
  final _details = _Details();
  late final _spaces = editableSpaces(ref);
  late String _spaceId = _spaces.first.id;
  String _worth = '';
  String _invested = '';
  Day _day = Day.today();

  /// An account that is there already. Empty for a new one.
  String? _accountId;

  @override
  void initState() {
    super.initState();
    if (widget.given case final given?) _take(given);
  }

  @override
  void fill(PassbookValue value) {
    _worth = typedMoney(value.value);
    _day = value.day;
    if (value.invested case final invested?) _invested = typedMoney(invested);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_name.text.isEmpty) _name.text = assetAsks(Texts.of(context), widget.kind).name;
  }

  @override
  void dispose() {
    _name.dispose();
    _holder.dispose();
    _details.provider.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) async {
    final navigator = Navigator.of(context);
    final isAdded = await send(() {
      final value = _value(texts, _worth);
      final name = _name.text.trim();
      final holder = _holder.text.trim();
      if (_accountId == null && name.isEmpty) throw FormProblem(texts.nameMissing);
      final details = _details.read(texts, widget.kind);
      final asset = AssetInput(
        target: _accountId == null
            ? AssetTarget(spaceId: _spaceId, name: name, holder: holder.isEmpty ? null : holder)
            : AssetTarget(accountId: _accountId),
        kind: details.kind,
        maturesOn: details.maturesOn,
        maturityValue: details.maturityValue,
        provider: details.provider,
        rate: details.rate,
        monthly: details.monthly,
        date: _day,
        value: value,
        invested: widget.kind.isLoan ? null : _optional(texts, _invested),
      );
      return saveWithFile(() async {
        late String id;
        await ref.read(changesProvider).wealth((service) async => id = await service.addAsset(asset));
        return id;
      });
    });
    if (isAdded && mounted) navigator.pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final kind = widget.kind;
    final look = assetLook(texts, kind);
    final accounts = ref.watch(accountsProvider);
    final free = [
      if (!kind.isLoan)
        for (final account in accounts.value ?? const <Account>[])
          if (account.canEdit && account.kind == AccountKind.investment && account.holds == null) account,
    ];
    return FormPage(
      title: texts.addThing(kindInText(texts, kind)),
      action: texts.addThing(kindInText(texts, kind)),
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: accounts.hasValue ? () => _save(texts) : null,
      children: [
        ...passbookFields(context, kind),
        const SizedBox.shrink(),
        BigAmount(
          key: ObjectKey(passbook),
          label: kind.isLoan ? texts.stillOwe : texts.worthToday,
          text: _worth,
          onChanged: (text) {
            _worth = text;
            clearFailure();
          },
        ),
        if (_accountId == null)
          TextField(
            key: const Key('name'),
            controller: _name,
            maxLength: 80,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(hintText: assetAsks(texts, kind).example, counterText: ''),
            onChanged: (_) => clearFailure(),
          ),
        if (!kind.isLoan) _investedField(context, _invested, passbook, (text) => _invested = text),
        ..._details.fields(texts, kind, () => setState(() {})),
        if (free.isNotEmpty) ...[
          OptionTile<String?>(
            icon: IconTile(icon: look.icon, tint: look.tint),
            label: texts.alreadyAccount,
            chosen: _accountId,
            options: [
              (null, texts.newAccount),
              for (final account in free) (account.id, '${account.name} (${spaceTitle(texts, account.spaceName)})'),
            ],
            onChosen: (id) => setState(() => _accountId = id),
          ),
          Text(texts.alreadyAccountHint, style: context.styles.bodySmall),
        ],
        if (_accountId == null) ...[
          SpaceTile(
            label: texts.space,
            spaces: _spaces,
            chosen: _spaceId,
            onChosen: (id) => setState(() => _spaceId = id),
          ),
          WordField(label: texts.holder, controller: _holder, hint: texts.holderHint),
        ],
        DayTile(
          label: kind.isLoan ? texts.owedOn : texts.worthThisOn,
          day: _day,
          last: Day.today(),
          onChosen: (day) => setState(() => _day = day),
        ),
      ],
    );
  }
}

/// Enters what something is worth, or what is still owed, on a day. Answers true once it is saved.
class ValueForm extends ConsumerStatefulWidget {
  const ValueForm(this.item, {this.given, super.key});

  final Asset item;

  /// Already read from a file.
  final GivenPassbook? given;

  @override
  ConsumerState<ValueForm> createState() => _ValueFormState();
}

class _ValueFormState extends ConsumerState<ValueForm> with Sending, Recognising, _FromPassbook {
  String _worth = '';
  late String _invested = widget.item.invested == null ? '' : typedMoney(widget.item.invested!);
  Day _day = Day.today();

  @override
  void initState() {
    super.initState();
    if (widget.given case final given?) _take(given);
  }

  @override
  void fill(PassbookValue value) {
    _worth = typedMoney(value.value);
    _day = value.day;
    if (value.invested case final invested?) _invested = typedMoney(invested);
  }

  Future<void> _save(Texts texts) async {
    final navigator = Navigator.of(context);
    final isSaved = await send(() {
      final value = AssetValueInput(
        date: _day,
        value: _value(texts, _worth),
        invested: widget.item.kind.isLoan ? null : _optional(texts, _invested),
      );
      return saveWithFile(() async {
        final id = widget.item.accountId;
        await ref.read(changesProvider).wealth((service) => service.setAssetValue(id, value));
        return id;
      });
    });
    if (isSaved && mounted) navigator.pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isLoan = widget.item.kind.isLoan;
    return FormPage(
      title: isLoan ? texts.updateOwed : texts.updateValue,
      action: texts.saveValue,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        ...passbookFields(context, widget.item.kind),
        if (passbook case (file: _, value: final read))
          AmountText(
            (show) => texts.valueChange(
              widget.item.name,
              show(widget.item.value),
              Day(widget.item.valueDate).full(texts.localeName),
              show(read.value),
              read.day.full(texts.localeName),
            ),
            style: context.styles.bodyMedium,
          ),
        const SizedBox.shrink(),
        BigAmount(
          key: ObjectKey(passbook),
          label: isLoan ? texts.stillOwe : texts.worthNow,
          text: _worth,
          onChanged: (text) {
            _worth = text;
            clearFailure();
          },
        ),
        DayTile(label: texts.onWhichDay, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
        if (!isLoan) _investedField(context, _invested, passbook, (text) => _invested = text),
      ],
    );
  }
}

/// Changes what is known about it, or takes that away.
class AssetDetailsForm extends ConsumerStatefulWidget {
  const AssetDetailsForm(this.item, {super.key});

  final Asset item;

  @override
  ConsumerState<AssetDetailsForm> createState() => _AssetDetailsFormState();
}

class _AssetDetailsFormState extends ConsumerState<AssetDetailsForm> with Sending {
  late final _details = _Details(widget.item);
  late AssetKind _kind = widget.item.kind;

  @override
  void dispose() {
    _details.provider.dispose();
    super.dispose();
  }

  Future<void> _chooseKind(Texts texts) async {
    final kinds = widget.item.kind.isLoan ? loanKinds : [for (final (_, kinds) in ownedKinds(texts)) ...kinds];
    final chosen = await chooseFrom<AssetKind>(
      context,
      title: texts.whatIsIt,
      chosen: _kind,
      choices: [
        for (final kind in kinds)
          Choice(
            value: kind,
            icon: IconTile(icon: assetLook(texts, kind).icon, tint: assetLook(texts, kind).tint),
            title: assetLook(texts, kind).label,
          ),
      ],
    );
    if (chosen != null && mounted) setState(() => _kind = chosen);
  }

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(
      context,
      title: texts.removeAsset,
      text: texts.removeAssetText(widget.item.name),
      action: texts.remove,
    );
    if (!isSure || !mounted) return;
    final navigator = Navigator.of(context);
    final isGone = await send(
      () => ref.read(changesProvider).wealth((service) => service.removeAsset(widget.item.accountId)),
    );
    // The page below has nothing to show any more.
    if (isGone && mounted) {
      navigator
        ..pop()
        ..pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = assetLook(texts, _kind);
    return FormPage(
      title: texts.changeEntry(widget.item.name),
      action: texts.saveChanges,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final details = _details.read(texts, _kind);
        return ref.read(changesProvider).wealth((service) => service.updateAsset(widget.item.accountId, details));
      }),
      children: [
        ChoiceTile(
          icon: IconTile(icon: look.icon, tint: look.tint),
          label: texts.whatIsIt,
          value: look.label,
          onTap: () => _chooseKind(texts),
        ),
        ..._details.fields(texts, _kind, () => setState(() {})),
        const Divider(),
        Align(
          alignment: Alignment.centerLeft,
          child: OutlinedButton(onPressed: isBusy ? null : () => _remove(texts), child: Text(texts.removeAsset)),
        ),
        Text(texts.removeAssetNote, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Says that it is over, and where the money went.
class CloseAssetForm extends ConsumerStatefulWidget {
  const CloseAssetForm(this.item, {super.key});

  final Asset item;

  @override
  ConsumerState<CloseAssetForm> createState() => _CloseAssetFormState();
}

class _CloseAssetFormState extends ConsumerState<CloseAssetForm> with Sending {
  late String _amount = typedMoney(
    widget.item.kind.isLoan ? widget.item.value.abs() : widget.item.maturityValue ?? widget.item.value,
  );
  Day _day = Day.today();

  /// A bank account until someone chooses. Choosing none is a choice too.
  String? _targetId;
  bool _hasChosen = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final isLoan = item.kind.isLoan;
    final accounts = ref.watch(accountsProvider);
    final targets = [
      for (final account in accounts.value ?? const <Account>[])
        if (account.canEdit &&
            account.spaceId == item.spaceId &&
            account.id != item.accountId &&
            account.holds != AccountHolds.split &&
            account.kind != AccountKind.loan &&
            account.foreign == null)
          account,
    ];
    final chosen = _hasChosen
        ? _targetId
        : targets.where((account) => account.kind == AccountKind.bank).firstOrNull?.id;
    return FormPage(
      title: isLoan ? texts.markPaidOff : texts.markClosed,
      action: isLoan ? texts.paidOff : texts.closeThing(item.name),
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: accounts.hasValue
          ? () => sendAndClose(() {
              final amount = chosen == null ? 0 : parseMoney(_amount) ?? 0;
              if (chosen != null && amount <= 0) throw FormProblem(texts.backInvalid);
              final close = CloseInput(
                date: _day,
                payout: chosen == null ? null : PayoutInput(toAccountId: chosen, amount: amount),
              );
              return ref.read(changesProvider).wealth((service) => service.closeAsset(item.accountId, close));
            })
          : null,
      children: [
        const SizedBox.shrink(),
        if (chosen != null)
          BigAmount(
            label: isLoan ? texts.lastPayment : texts.gotBack,
            text: _amount,
            onChanged: (text) {
              _amount = text;
              clearFailure();
            },
          ),
        OptionTile<String?>(
          icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
          label: isLoan ? texts.paidFrom : texts.moneyWentTo,
          chosen: chosen,
          options: [(null, texts.noTransfer), for (final account in targets) (account.id, account.name)],
          onChosen: (id) => setState(() {
            _targetId = id;
            _hasChosen = true;
          }),
        ),
        Text(texts.closeHint, style: context.styles.bodySmall),
        DayTile(label: texts.date, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
        Text(texts.canUndo, style: context.styles.bodySmall),
      ],
    );
  }
}
