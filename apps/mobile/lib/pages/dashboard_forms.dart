import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/dashboard_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/dashboard_card_view.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart';

class PeriodTile extends StatelessWidget {
  const PeriodTile({required this.period, required this.onChosen, super.key});

  final DashboardPeriod period;
  final ValueChanged<DashboardPeriod> onChosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return OptionTile(
      icon: const IconTile(icon: LucideIcons.calendarRange, tint: 5),
      label: texts.timeWord,
      chosen: period,
      options: periodNames(texts),
      onChosen: onChosen,
    );
  }
}

/// Everything about one card. What it will look like stands at the top.
class CardForm extends ConsumerStatefulWidget {
  const CardForm({required this.card, required this.scope, this.isNew = false, super.key});

  final DashboardCard card;
  final DashboardScope scope;
  final bool isNew;

  @override
  ConsumerState<CardForm> createState() => _CardFormState();
}

class _CardFormState extends ConsumerState<CardForm> {
  static const _pause = Duration(milliseconds: 400);

  late DashboardCard _card = widget.card;

  /// What the picture at the top is about. Typing should not ask the server for each letter.
  late DashboardCard _shown = _card;
  Timer? _timer;
  late final _title = TextEditingController(text: _card.title);
  late final _text = TextEditingController(text: _card.text);
  late final _search = TextEditingController(text: _card.search);
  late String _limit = '${_card.limit}';
  bool _hasMore = false;

  @override
  void initState() {
    super.initState();
    _title.addListener(() => _type((card) => card.title = _title.text.trim()));
    _text.addListener(() => _type((card) => card.text = _text.text));
    _search.addListener(() => _type((card) => card.search = _search.text));
  }

  @override
  void dispose() {
    _timer?.cancel();
    _title.dispose();
    _text.dispose();
    _search.dispose();
    super.dispose();
  }

  void _type(void Function(DashboardCard card) change) {
    _card = _card.changed(change);
    _timer?.cancel();
    _timer = Timer(_pause, () => setState(() => _shown = _card));
  }

  void _change(void Function(DashboardCard card) change) => setState(() {
    _timer?.cancel();
    _shown = _card = repaired(_card.changed(change));
  });

  List<Widget> _question(Texts texts) {
    final splits = splitsFor(_card);
    final isSplit = _card.look != CardLook.donut && _card.look != CardLook.number;
    return [
      OptionTile(
        icon: const IconTile(icon: LucideIcons.hash, tint: 0),
        label: texts.numberWord,
        chosen: _card.measure,
        options: [
          for (final measure in CardMeasure.values)
            if (measure != CardMeasure.unknownDefaultOpenApi) (measure, measureName(texts, measure)),
        ],
        onChosen: (measure) => _change((card) => card.measure = measure),
      ),
      OptionTile(
        icon: const IconTile(icon: LucideIcons.rows3, tint: 1),
        label: texts.byWord,
        chosen: _card.group,
        options: [for (final group in groupsFor(_card.measure)) (group, groupName(texts, group))],
        onChosen: (group) => _change((card) => card.group = group),
      ),
      if (splits.isNotEmpty && isSplit) ...[
        OptionTile<CardSplit?>(
          icon: const IconTile(icon: LucideIcons.palette, tint: 3),
          label: texts.splitByWord,
          chosen: _card.split,
          options: [(null, texts.notSplit), for (final split in splits) (split, splitName(texts, split))],
          onChosen: (split) => _change((card) => card.split = split),
        ),
        Text(texts.splitByHint, style: context.styles.bodySmall),
      ],
    ];
  }

  List<Widget> _filters(Texts texts) {
    final spaceId = widget.scope.spaceId;
    bool isShown(String id) => spaceId == null || id == spaceId;
    final kind = _card.measure == CardMeasure.received ? CategoryKind.income : CategoryKind.expense;
    final categories = {
      for (final MapEntry(key: id, value: own)
          in (ref.watch(allCategoriesProvider).value ?? const <String, List<Category>>{}).entries)
        if (isShown(id))
          for (final category in own)
            if (_card.measure == CardMeasure.kept || category.kind == kind) category.name,
      ..._card.categories,
    };
    final tags = {
      for (final tag in ref.watch(tagsProvider).value ?? const <Tag>[])
        if (isShown(tag.spaceId)) tag.name,
      ..._card.tags,
    };
    final accounts = (ref.watch(accountsProvider).value ?? const <Account>[]).where((item) => isShown(item.spaceId));
    return [
      WordField(
        key: const Key('search'),
        label: texts.onlyWithName,
        controller: _search,
        example: texts.suchAsSwiggy,
        maxLength: 100,
      ),
      _Several(
        title: texts.onlyCategories,
        all: [for (final name in categories) (name, categoryTitle(texts, name))],
        chosen: _card.categories,
        onChanged: (next) => _change((card) => card.categories = next),
      ),
      _Several(
        title: texts.onlyTags,
        all: [for (final name in tags) (name, name)],
        chosen: _card.tags,
        onChanged: (next) => _change((card) => card.tags = next),
      ),
      _Several(
        title: texts.onlyAccounts,
        all: [for (final account in accounts) (account.id, account.name)],
        chosen: _card.accounts,
        onChanged: (next) => _change((card) => card.accounts = next),
      ),
      NumberField(
        label: texts.showAtMost,
        text: _limit,
        decimals: 0,
        hint: Text(texts.showAtMostHint, style: context.styles.bodySmall),
        onChanged: (text) {
          _limit = text;
          _type((card) => card.limit = (int.tryParse(text) ?? 1).clamp(1, 50));
        },
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isNote = _card.source_ == CardSource.text;
    final isEntries = _card.source_ == CardSource.entries;
    return FormPage(
      title: widget.isNew ? texts.addCardTitle : texts.changeCard,
      action: widget.isNew ? texts.addCardTitle : texts.done,
      onSave: () => Navigator.pop(context, _card),
      children: [
        DashboardCardView(card: _shown, scope: widget.scope, isStill: true),
        ChoicePills(
          title: texts.show,
          options: [
            (CardSource.entries, texts.moneyInOut),
            (CardSource.netWorth, texts.netWorth),
            (CardSource.text, texts.aNote),
          ],
          chosen: _card.source_,
          onChosen: (source) => _change((card) {
            card.source_ = source;
            if (source == CardSource.netWorth) card.look = CardLook.area;
          }),
        ),
        if (isNote)
          WordField(key: const Key('text'), label: texts.textWord, controller: _text, lines: 4, maxLength: 2000),
        if (isEntries) ..._question(texts),
        if (!isNote)
          Pills(
            title: texts.lookWord,
            children: [
              for (final look in looksFor(_card))
                FilterPill(
                  label: lookOfCard(texts, look).label,
                  icon: lookOfCard(texts, look).icon,
                  isOn: _card.look == look,
                  onTap: () => _change((card) => card.look = look),
                ),
            ],
          ),
        ChoicePills(
          title: texts.sizeWord,
          options: [
            (smallCard, texts.smallSize),
            (mediumCard, texts.mediumSize),
            (tallCard, texts.tallSize),
            (wideCard, texts.wideSize),
          ],
          chosen: (w: _card.w, h: _card.h),
          onChosen: (size) => _change(
            (card) => card
              ..w = size.w
              ..h = size.h,
          ),
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: Semantics(
            expanded: _hasMore,
            child: TextButton.icon(
              onPressed: () => setState(() => _hasMore = !_hasMore),
              icon: Icon(_hasMore ? LucideIcons.chevronUp : LucideIcons.chevronDown, size: 16),
              label: Text(texts.nameTimeFilters),
            ),
          ),
        ),
        if (_hasMore) ...[
          WordField(
            key: const Key('name'),
            label: texts.nameWord,
            controller: _title,
            example: titleOf(texts, _card.changed((card) => card.title = '')),
          ),
          if (!isNote) ...[
            OptionTile<DashboardPeriod?>(
              icon: const IconTile(icon: LucideIcons.calendarRange, tint: 5),
              label: texts.timeWord,
              chosen: _card.period,
              options: [
                (null, texts.sameAsDashboard(lowered(texts, periodName(texts, widget.scope.period)))),
                ...periodNames(texts),
              ],
              onChosen: (period) => _change((card) => card.period = period),
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(texts.compareBefore, style: context.styles.titleSmall),
              subtitle: Text(texts.compareBeforeText, style: context.styles.bodySmall),
              value: _card.compare,
              onChanged: (isOn) => _change((card) => card.compare = isOn),
            ),
          ],
          if (isEntries) ..._filters(texts),
        ],
      ],
    );
  }
}

/// Any number of a list. None chosen means all of them.
class _Several extends StatelessWidget {
  const _Several({required this.title, required this.all, required this.chosen, required this.onChanged});

  final String title;
  final List<(String, String)> all;
  final List<String> chosen;
  final ValueChanged<List<String>> onChanged;

  @override
  Widget build(BuildContext context) {
    if (all.isEmpty) return const SizedBox.shrink();
    return Pills(
      title: title,
      children: [
        for (final (id, name) in all)
          FilterPill(
            label: name,
            isOn: chosen.contains(id),
            onTap: () => onChanged(chosen.contains(id) ? [...chosen.where((other) => other != id)] : [...chosen, id]),
          ),
        if (chosen.isNotEmpty) TextButton(onPressed: () => onChanged([]), child: Text(Texts.of(context).showAllAgain)),
      ],
    );
  }
}

typedef DashboardSettingsOf = ({String name, DashboardPeriod period, String? spaceId, DashboardSpacing spacing});

/// What counts for the whole page. How wide it is in a browser is only asked there.
class DashboardSettings extends ConsumerStatefulWidget {
  const DashboardSettings({required this.dashboard, required this.onSave, required this.onRemove, super.key});

  final Dashboard dashboard;
  final ValueChanged<DashboardSettingsOf> onSave;
  final Future<void> Function() onRemove;

  @override
  ConsumerState<DashboardSettings> createState() => _DashboardSettingsState();
}

class _DashboardSettingsState extends ConsumerState<DashboardSettings> with Sending {
  late final _name = TextEditingController(text: widget.dashboard.name);
  late DashboardPeriod _period = widget.dashboard.period;
  late String? _spaceId = widget.dashboard.spaceId;
  late DashboardSpacing _spacing = widget.dashboard.spacing;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(
      context,
      title: texts.deleteForGood(widget.dashboard.name),
      action: texts.deleteDashboard,
    );
    if (isSure) await sendAndClose(widget.onRemove);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    return FormPage(
      title: texts.pageSettings,
      action: texts.done,
      failure: failure,
      isBusy: isBusy,
      onSave: () {
        final name = _name.text.trim();
        widget.onSave((
          name: name.isEmpty ? widget.dashboard.name : name,
          period: _period,
          spaceId: _spaceId,
          spacing: _spacing,
        ));
        Navigator.pop(context);
      },
      children: [
        WordField(key: const Key('name'), label: texts.nameWord, controller: _name, maxLength: 60),
        PeriodTile(period: _period, onChosen: (period) => setState(() => _period = period)),
        Text(texts.forAllCards, style: context.styles.bodySmall),
        if (spaces.length > 1)
          OptionTile<String?>(
            icon: const IconTile(icon: LucideIcons.wallet, tint: 0),
            label: texts.space,
            chosen: _spaceId,
            options: [(null, texts.allMyMoney), for (final space in spaces) (space.id, spaceTitle(texts, space.name))],
            onChosen: (id) => setState(() => _spaceId = id),
          ),
        ChoicePills(
          title: texts.roomBetween,
          options: [
            (DashboardSpacing.close, texts.closeSpacing),
            (DashboardSpacing.normal, texts.normalSize),
            (DashboardSpacing.roomy, texts.roomySpacing),
          ],
          chosen: _spacing,
          onChosen: (spacing) => setState(() => _spacing = spacing),
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton.icon(
            style: TextButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy ? null : () => _remove(texts),
            icon: const Icon(LucideIcons.trash2, size: 16),
            label: Text(texts.deleteDashboard),
          ),
        ),
      ],
    );
  }
}
