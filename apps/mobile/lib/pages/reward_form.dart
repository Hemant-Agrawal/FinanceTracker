import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/reward_entries.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show RewardCard, RewardKind, RewardPlan, RewardPlanInput, RewardRule, RewardRuleInput;

const _hundred = 10000;

/// A payment that shows what a rate means.
const _example = 100000;

/// What the server takes for a name.
const _nameLength = 60;

/// What is typed for one rate. Kept as text until it is saved.
class _Rate {
  _Rate({this.earn = '', this.per = '100'});

  _Rate.of(Texts texts, RewardKind kind, RewardRule rule)
    : earn = typedReward(kind, rule.earn),
      per = typedMoney(kind == RewardKind.points ? rule.per : _hundred),
      cap = rule.cap == null ? '' : typedReward(kind, rule.cap!),
      categories = {...rule.categories},
      baseAfterCap = rule.baseAfterCap {
    shops.text = rule.texts.join(', ');
    name.text = categoryTitles(texts, rule.label);
  }

  String earn;
  String per;
  String cap = '';
  Set<String> categories = {};
  bool baseAfterCap = false;
  final shops = TextEditingController();
  final name = TextEditingController();

  /// Cashback is typed in percent. 5% is 5 rupees for every 100.
  ({int earn, int per})? read(RewardKind kind) {
    final given = readReward(kind, earn);
    if (given == null) return null;
    if (kind != RewardKind.points) return given > _hundred ? null : (earn: given, per: _hundred);
    final step = parseMoney(per) ?? 0;
    return step == 0 ? null : (earn: given, per: step);
  }

  void dispose() {
    shops.dispose();
    name.dispose();
  }
}

String _short(String text) => text.length <= _nameLength ? text : text.substring(0, _nameLength);

/// What a card gives for each payment: a usual rate, and special ones for some categories or shops.
class RewardForm extends ConsumerStatefulWidget {
  const RewardForm(this.card, {super.key});

  final RewardCard card;

  @override
  ConsumerState<RewardForm> createState() => _RewardFormState();
}

class _RewardFormState extends ConsumerState<RewardForm> with Sending {
  late final RewardPlan? _plan = widget.card.plan;
  late RewardKind _kind = _plan?.kind ?? RewardKind.cashback;
  late final _usual = _Rate(
    earn: _plan == null ? '1' : typedReward(_plan.kind, _plan.earn),
    per: typedMoney(_plan?.kind == RewardKind.points ? _plan!.per : _hundred),
  );
  final List<_Rate> _rates = [];

  /// Removed ones are only cleaned up at the end, while their fields may still be fading out.
  final List<_Rate> _removed = [];
  late String _cap = _plan?.cap == null ? '' : typedReward(_plan!.kind, _plan.cap!);
  late String _worth = _plan?.pointValue == null
      ? ''
      : typedMoney(_plan!.pointValue!, decimals: 4).replaceFirst(RegExp(r'(?<=\.\d+)0+$'), '');
  late String _months = '${_plan?.validMonths ?? ''}';
  bool _isFilled = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_isFilled) return;
    _isFilled = true;
    final texts = Texts.of(context);
    _rates.addAll([for (final rule in _plan?.rules ?? const <RewardRule>[]) _Rate.of(texts, _plan!.kind, rule)]);
  }

  @override
  void dispose() {
    for (final rate in [_usual, ..._rates, ..._removed]) {
      rate.dispose();
    }
    super.dispose();
  }

  /// Empty means no limit.
  int? _readCap(String text, String problem) {
    if (text.trim().isEmpty) return null;
    final cap = readReward(_kind, text) ?? 0;
    return cap == 0 ? throw FormProblem(problem) : cap;
  }

  RewardPlanInput _read(Texts texts, int? statementDay) {
    final isPoints = _kind == RewardKind.points;
    final usual = _usual.read(_kind) ?? (throw FormProblem(texts.usualRateBad));
    final cap = _readCap(_cap, texts.capBad);
    final worth = parseMoney(_worth, decimals: 4) ?? 0;
    if (isPoints && worth == 0) throw FormProblem(texts.pointWorthBad);
    final months = parseMoney(_months, decimals: 0) ?? 0;
    return RewardPlanInput(
      kind: _kind,
      earn: usual.earn,
      per: usual.per,
      cap: cap,
      statementDay: statementDay,
      pointValue: isPoints ? worth : null,
      validMonths: isPoints && months > 0 ? months : null,
      rules: [for (final rate in _rates) _readRule(texts, rate)],
    );
  }

  RewardRuleInput _readRule(Texts texts, _Rate rate) {
    final typed = rate.name.text.trim();
    final shops = rate.shops.text.split(',').map((shop) => shop.trim()).where((shop) => shop.isNotEmpty).toList();
    // Without a name, it is called after what it is for.
    final titles = rate.categories.map((name) => categoryTitle(texts, name)).join(', ');
    final name = typed.isNotEmpty
        ? typed
        : titles.isNotEmpty
        ? titles
        : shops.join(', ');
    final read = rate.read(_kind) ?? (throw FormProblem(texts.rateBad(name.isEmpty ? texts.eachSpecial : name)));
    final cap = _readCap(rate.cap, texts.limitBad(name));
    return RewardRuleInput(
      earn: read.earn,
      per: read.per,
      label: _short(categoryNames(texts, name)),
      categories: [...rate.categories],
      texts: shops,
      cap: cap,
      baseAfterCap: cap != null && rate.baseAfterCap,
    );
  }

  Future<void> _save(Texts texts) => sendAndClose(() async {
    _read(texts, null);
    // The day of the bill belongs to the card, and stays as it is.
    final overview = await ref.read(cardOverviewProvider(widget.card.accountId).future);
    final plan = _read(texts, overview.terms.statementDay);
    await ref.read(changesProvider).rewards((service) => service.savePlan(widget.card.accountId, plan));
  });

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(context, title: texts.removeRatesAsk(widget.card.account), action: texts.removeRates);
    if (!isSure || !mounted) return;
    await sendAndClose(() => ref.read(changesProvider).rewards((service) => service.removePlan(widget.card.accountId)));
  }

  void _change(VoidCallback change) => setState(() {
    change();
    failure = null;
  });

  /// Cashback in percent, or points for every so many rupees.
  List<Widget> _rateFields(Texts texts, _Rate rate) {
    final isPoints = _kind == RewardKind.points;
    return [
      NumberField(
        key: ValueKey((rate, _kind, 'earn')),
        label: isPoints ? texts.pointsKind : texts.percentBack,
        text: rate.earn,
        decimals: isPoints ? 0 : 2,
        onChanged: (text) => _change(() => rate.earn = text),
      ),
      if (isPoints)
        NumberField(
          key: ValueKey((rate, 'per')),
          label: texts.pointsEvery,
          text: rate.per,
          onChanged: (text) => _change(() => rate.per = text),
        ),
    ];
  }

  Widget _capField(Texts texts, Key key, String text, ValueChanged<String> onChanged) {
    final isPoints = _kind == RewardKind.points;
    return NumberField(
      key: key,
      label: texts.mostInOne(isPoints ? texts.inPoints : texts.inRupees),
      text: text,
      decimals: isPoints ? 0 : 2,
      example: texts.noLimit,
      onChanged: onChanged,
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    // Asked for now, so that it is there when someone saves.
    ref.watch(cardOverviewProvider(widget.card.accountId));
    final names = ref.watch(categoriesProvider(widget.card.spaceId)).value?.expense ?? const <String>[];
    final isPoints = _kind == RewardKind.points;
    final usual = _usual.read(_kind);
    return FormPage(
      title: '${texts.ratesOf} ${widget.card.account}',
      action: texts.saveRates,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        Text(texts.copyRates, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
        ChoicePills<RewardKind>(
          title: texts.whatGives,
          options: [(RewardKind.cashback, texts.cashback), (RewardKind.points, texts.pointsKind)],
          chosen: _kind,
          onChosen: (kind) => _change(() => _kind = kind),
        ),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              Text(texts.onEverything, style: context.styles.titleSmall),
              ..._rateFields(texts, _usual),
              if (usual != null)
                Text(
                  isPoints
                      ? texts.givesPoints(formatMoney(_example), groupDigits('${_example ~/ usual.per * usual.earn}'))
                      : texts.givesBack(formatMoney(_example), formatMoney(_example * usual.earn ~/ usual.per)),
                  style: context.styles.bodySmall,
                ),
            ],
          ),
        ),
        if (isPoints) ...[
          NumberField(
            key: const Key('worth'),
            label: texts.pointWorth,
            text: _worth,
            decimals: 4,
            example: '0.25',
            onChanged: (text) => _change(() => _worth = text),
          ),
          NumberField(
            label: texts.pointsValid,
            text: _months,
            decimals: 0,
            example: texts.noEnd,
            onChanged: (text) => _change(() => _months = text),
          ),
        ],
        Heading(texts.specialRates, style: context.styles.titleMedium),
        Text(texts.specialRatesText, style: context.styles.bodySmall),
        for (final (index, rate) in _rates.indexed)
          Panel(
            key: ObjectKey(rate),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 12,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(texts.specialNumber('${index + 1}'), style: context.styles.titleSmall)),
                    IconButton(
                      tooltip: texts.removeSpecial('${index + 1}'),
                      icon: const Icon(LucideIcons.trash2, size: 18),
                      onPressed: () => _change(() => _removed.add(_rates.removeAt(index))),
                    ),
                  ],
                ),
                ..._rateFields(texts, rate),
                Pills(
                  children: [
                    for (final name in {...names, ...rate.categories})
                      FilterPill(
                        label: categoryTitle(texts, name),
                        isOn: rate.categories.contains(name),
                        onTap: () => _change(
                          () =>
                              rate.categories.contains(name) ? rate.categories.remove(name) : rate.categories.add(name),
                        ),
                      ),
                  ],
                ),
                WordField(
                  label: texts.orShops,
                  controller: rate.shops,
                  example: texts.shopsExample,
                  hint: texts.shopsHint,
                  maxLength: 500,
                ),
                _capField(texts, ValueKey((rate, _kind, 'cap')), rate.cap, (text) => _change(() => rate.cap = text)),
                if (rate.cap.trim().isNotEmpty)
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(texts.aboveUsual, style: context.styles.titleSmall),
                    value: rate.baseAfterCap,
                    onChanged: (isOn) => _change(() => rate.baseAfterCap = isOn),
                  ),
                WordField(
                  label: texts.nameOptional,
                  controller: rate.name,
                  example: texts.diningOffer,
                  maxLength: _nameLength,
                ),
              ],
            ),
          ),
        OutlinedButton.icon(
          onPressed: () => _change(() => _rates.add(_Rate())),
          icon: const Icon(LucideIcons.plus, size: 18),
          label: Text(texts.addSpecial),
        ),
        Heading(texts.capOfCard, style: context.styles.titleMedium),
        _capField(texts, ValueKey((_kind, 'cap')), _cap, (text) => _change(() => _cap = text)),
        if (_plan != null)
          TextButton(
            style: TextButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy ? null : () => _remove(texts),
            child: Text(texts.removeRates),
          ),
      ],
    );
  }
}
