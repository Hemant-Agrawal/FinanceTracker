import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/history_filter.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/history_words.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/history_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/period_days.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/transaction_filters.dart';

/// Who changed what about the own money, and how it was before. Nobody can change these lines.
class HistoryPage extends ConsumerStatefulWidget {
  const HistoryPage({super.key});

  @override
  ConsumerState<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends ConsumerState<HistoryPage> {
  final _search = TextEditingController();
  Timer? _wait;
  String _asked = '';
  String? _spaceId;
  var _areas = <int>{};
  bool _byAi = false;
  Period _period = anyTime;

  @override
  void dispose() {
    _wait?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _typed(String text) {
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 400), () => setState(() => _asked = text.trim()));
  }

  void _clear() {
    _wait?.cancel();
    _search.clear();
    setState(() {
      _asked = '';
      _areas = {};
      _byAi = false;
      _period = anyTime;
    });
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final areas = historyAreas(texts);
    final filter = HistoryFilter(
      spaceId: _spaceId,
      search: _asked,
      searchActions: actionsWith(texts, _asked),
      areas: [for (final index in _areas) ...areas[index].$2],
      byAi: _byAi,
      period: _period,
    );
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.history)),
      body: SafeArea(
        top: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            MediaQuery.withClampedTextScaling(
              // It takes its room from the list all the time.
              maxScaleFactor: 1.4,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
                    child: Semantics(
                      label: texts.searchHistory,
                      child: TextField(
                        controller: _search,
                        maxLength: 100,
                        textInputAction: TextInputAction.search,
                        onChanged: _typed,
                        decoration: InputDecoration(
                          counterText: '',
                          hintText: texts.searchHistory,
                          prefixIcon: const Icon(LucideIcons.search, size: 18),
                        ),
                      ),
                    ),
                  ),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, 8),
                    child: Semantics(
                      container: true,
                      label: texts.quickFilters,
                      child: Row(
                        spacing: 8,
                        children: [
                          FilterPill(
                            label: periodTitle(texts, _period),
                            icon: LucideIcons.calendar,
                            isOn: _period != anyTime,
                            onTap: () => openSheet(
                              context,
                              _PeriodSheet(period: _period, onChanged: (period) => setState(() => _period = period)),
                            ),
                          ),
                          for (final (index, (label, _)) in areas.indexed)
                            FilterPill(
                              label: label,
                              isOn: _areas.contains(index),
                              onTap: () => setState(() => _areas = toggled(_areas, index)),
                            ),
                          FilterPill(
                            label: texts.byAi,
                            icon: LucideIcons.sparkles,
                            isOn: _byAi,
                            onTap: () => setState(() => _byAi = !_byAi),
                          ),
                          if (!filter.isEmpty) TextButton(onPressed: _clear, child: Text(texts.clearAll)),
                        ],
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
                    child: SpacePills(chosen: _spaceId, onChosen: (id) => setState(() => _spaceId = id)),
                  ),
                ],
              ),
            ),
            const Divider(),
            Expanded(child: HistoryList(filter, showsSpace: _spaceId == null)),
          ],
        ),
      ),
    );
  }
}

class _PeriodSheet extends StatefulWidget {
  const _PeriodSheet({required this.period, required this.onChanged});

  final Period period;
  final ValueChanged<Period> onChanged;

  @override
  State<_PeriodSheet> createState() => _PeriodSheetState();
}

class _PeriodSheetState extends State<_PeriodSheet> {
  late Period _period = widget.period;

  void _choose(Period period) {
    setState(() => _period = period);
    widget.onChanged(period);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final known = periodsOf(Day.today());
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 12,
          children: [
            ChoicePills<Period>(
              chosen: _period,
              onChosen: _choose,
              options: [
                for (final period in [anyTime, known.thisMonth, known.lastMonth, known.lastMonths, known.financialYear])
                  (period, periodTitle(texts, period)),
              ],
            ),
            PeriodDays(period: _period, onChanged: _choose),
            FilledButton(onPressed: () => Navigator.pop(context), child: Text(texts.done)),
          ],
        ),
      ),
    );
  }
}

/// What happened to one account, fund or transaction.
class HistoryOfPage extends StatelessWidget {
  const HistoryOfPage({required this.id, required this.name, this.withEntries = false, super.key});

  final String id;
  final String name;

  /// Also what was changed about the transactions of an account.
  final bool withEntries;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: BarTitle(Texts.of(context).historyOf(name))),
    body: SafeArea(
      top: false,
      child: HistoryList(HistoryFilter(subject: id, withEntries: withEntries)),
    ),
  );
}

/// Opens the history of an account or a fund.
class HistoryButton extends StatelessWidget {
  const HistoryButton({required this.id, required this.name, super.key});

  final String id;
  final String name;

  @override
  Widget build(BuildContext context) => IconButton(
    tooltip: Texts.of(context).historyOf(name),
    icon: const Icon(LucideIcons.history, size: 20),
    onPressed: () => openPage(context, HistoryOfPage(id: id, name: name, withEntries: true)),
  );
}
