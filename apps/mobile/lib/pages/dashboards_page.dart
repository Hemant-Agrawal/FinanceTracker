import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/dashboard_forms.dart';
import 'package:richebutler/providers/insights_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/dashboard_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/ids.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/dashboard_card_view.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart'
    show Category, Dashboard, DashboardCard, DashboardInput, DashboardName, DashboardSpacing;

/// Pages with numbers and charts that someone put together. Only they see them.
class DashboardsPage extends ConsumerStatefulWidget {
  const DashboardsPage({super.key});

  @override
  ConsumerState<DashboardsPage> createState() => _DashboardsPageState();
}

class _DashboardsPageState extends ConsumerState<DashboardsPage> with Sending {
  /// The one that is open. Empty for the first one.
  String? _id;
  bool _isEditing = false;

  Future<void> _add(DashboardInput dashboard) async {
    await send(() async {
      final id = await ref.read(insightsServiceProvider).addDashboard(dashboard);
      ref.invalidate(dashboardsProvider);
      await ref.read(dashboardsProvider.future);
      if (!mounted) return;
      setState(() {
        _id = id;
        // An empty page has nothing to look at yet.
        _isEditing = dashboard.cards.isEmpty;
      });
    });
  }

  Future<void> _remove(String id) async {
    await ref.read(insightsServiceProvider).removeDashboard(id);
    ref.invalidate(dashboardsProvider);
    if (!mounted) return;
    setState(() {
      _id = null;
      _isEditing = false;
    });
  }

  Future<void> _choose(Texts texts, List<DashboardName> all, String current) async {
    const isNew = '';
    Widget picture(IconData icon) => IconTile(icon: icon, tint: 3);
    final id = await chooseFrom<String>(
      context,
      title: texts.customDashboards,
      chosen: current,
      choices: [
        for (final item in all) Choice(value: item.id, icon: picture(LucideIcons.layoutDashboard), title: item.name),
        Choice(value: isNew, icon: picture(LucideIcons.plus), title: texts.newDashboard),
      ],
    );
    if (id == null || !mounted) return;
    if (id == isNew) return _add(DashboardInput(name: texts.dashboardNumber('${all.length + 1}')));
    setState(() {
      _id = id;
      _isEditing = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final list = ref.watch(dashboardsProvider);
    final all = list.value;
    final id = all?.where((item) => item.id == _id).firstOrNull?.id ?? all?.firstOrNull?.id;
    return SectionPage(
      title: texts.customDashboards,
      onRefresh: () {
        ref.invalidate(cardDataProvider);
        if (id != null) ref.invalidate(dashboardProvider(id));
        return ref.refresh(dashboardsProvider.future);
      },
      action: id == null
          ? null
          : _isEditing
          ? TextButton(onPressed: () => setState(() => _isEditing = false), child: Text(texts.done))
          : IconButton(
              tooltip: texts.edit,
              onPressed: () => setState(() => _isEditing = true),
              icon: const Icon(LucideIcons.pencil, size: 18),
            ),
      children: [
        FailureLine(failure),
        if (all == null && list.hasError)
          Problem(text: failureText(texts, list.error!), onRetry: () => ref.invalidate(dashboardsProvider))
        else if (all == null)
          const Skeleton(height: 280)
        else if (id == null)
          Panel(
            child: Message(
              icon: LucideIcons.layoutDashboard,
              title: texts.ownPage,
              text: texts.ownPageText,
              action: Wrap(
                spacing: 8,
                runSpacing: 8,
                alignment: WrapAlignment.center,
                children: [
                  FilledButton(
                    onPressed: isBusy ? null : () => _add(exampleDashboard(texts.myDashboard)),
                    child: Text(texts.startExample),
                  ),
                  OutlinedButton(
                    onPressed: isBusy ? null : () => _add(DashboardInput(name: texts.myDashboard)),
                    child: Text(texts.startEmpty),
                  ),
                ],
              ),
            ),
          )
        else
          _OneDashboard(
            id,
            key: ValueKey(id),
            isEditing: _isEditing,
            onEdit: () => setState(() => _isEditing = true),
            onChoose: () => _choose(texts, all, id),
            onRemove: () => _remove(id),
          ),
      ],
    );
  }
}

class _OneDashboard extends ConsumerWidget {
  const _OneDashboard(
    this.id, {
    required this.isEditing,
    required this.onEdit,
    required this.onChoose,
    required this.onRemove,
    super.key,
  });

  final String id;
  final bool isEditing;
  final VoidCallback onEdit;
  final VoidCallback onChoose;
  final Future<void> Function() onRemove;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final provider = dashboardProvider(id);
    final answer = ref.watch(provider);
    final draft = answer.value;
    if (draft == null) {
      return answer.hasError
          ? Problem(text: failureText(texts, answer.error!), onRetry: () => ref.invalidate(provider))
          : const Skeleton(height: 280);
    }
    final notifier = ref.read(provider.notifier);
    final dashboard = draft.dashboard;
    final cards = dashboard.cards;
    final scope = _scopeOf(ref, dashboard);

    Future<void> editCard(DashboardCard card, {bool isNew = false}) async {
      final changed = await openForm<DashboardCard>(context, CardForm(card: card, scope: scope, isNew: isNew));
      if (changed != null) await notifier.change((next) => next.cards = withCard(next.cards, changed));
    }

    void add() {
      onEdit();
      editCard(newCard(y: bottomOf(cards)), isNew: true).ignore();
    }

    final canAdd = cards.length < mostCards;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Sizes.gap,
      children: [
        ChoiceTile(
          icon: const IconTile(icon: LucideIcons.layoutDashboard, tint: 3),
          label: texts.customDashboards,
          value: dashboard.name,
          onTap: onChoose,
        ),
        if (isEditing)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                onPressed: canAdd ? add : null,
                icon: const Icon(LucideIcons.plus, size: 16),
                label: Text(texts.addCardTitle),
              ),
              OutlinedButton.icon(
                onPressed: () => openForm<void>(
                  context,
                  DashboardSettings(
                    dashboard: dashboard,
                    onSave: (settings) => notifier.change(
                      (next) => next
                        ..name = settings.name
                        ..period = settings.period
                        ..spaceId = settings.spaceId
                        ..spacing = settings.spacing,
                    ),
                    onRemove: onRemove,
                  ),
                ),
                icon: const Icon(LucideIcons.settings2, size: 16),
                label: Text(texts.pageSettings),
              ),
              OutlinedButton.icon(
                onPressed: draft.past.isEmpty ? null : notifier.undo,
                icon: const Icon(LucideIcons.undo2, size: 16),
                label: Text(texts.undo),
              ),
            ],
          )
        else
          PeriodTile(period: dashboard.period, onChosen: (period) => notifier.change((next) => next.period = period)),
        if (draft.failure case final failure?)
          Row(
            children: [
              Expanded(child: FailureLine(failure)),
              // Someone changed it elsewhere, so what is here can no longer be saved.
              if (failure is RequestFailure && failure.status == 409)
                TextButton(onPressed: () => ref.invalidate(provider), child: Text(texts.reload))
              else
                TextButton(onPressed: notifier.retry, child: Text(texts.tryAgain)),
            ],
          ),
        if (cards.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.layoutDashboard,
              title: texts.noCardsYet,
              text: texts.noCardsText,
              action: OutlinedButton(onPressed: add, child: Text(texts.addCardTitle)),
            ),
          )
        else
          _Cards(
            cards: inOrder(cards),
            spacing: dashboard.spacing,
            builder: (card, place) => DashboardCardView(
              key: ValueKey(card.id),
              card: card,
              scope: scope,
              isStill: isEditing,
              action: isEditing
                  ? _CardMenu(
                      name: titleOf(texts, card),
                      onUp: place == 0
                          ? null
                          : () => notifier.change((next) => next.cards = moved(next.cards, card.id, -1)),
                      onDown: place == cards.length - 1
                          ? null
                          : () => notifier.change((next) => next.cards = moved(next.cards, card.id, 1)),
                      onChange: () => editCard(card),
                      onCopy: canAdd
                          ? () => notifier.change((next) {
                              final copy = card.changed(
                                (copy) => copy
                                  ..id = newId()
                                  ..y = bottomOf(next.cards),
                              );
                              next.cards = tidied([...next.cards, copy]);
                            })
                          : null,
                      onRemove: () => notifier.change(
                        (next) => next.cards = tidied(next.cards.where((other) => other.id != card.id).toList()),
                      ),
                    )
                  : null,
            ),
          ),
      ],
    );
  }

  DashboardScope _scopeOf(WidgetRef ref, Dashboard dashboard) {
    final spaces = ref.watch(signedInProvider).me.spaces;
    // Someone can have left the space this was made for.
    final spaceId = spaces.where((space) => space.id == dashboard.spaceId).firstOrNull?.id;
    final categories = ref.watch(allCategoriesProvider).value ?? const <String, List<Category>>{};
    return (
      period: dashboard.period,
      spaceId: spaceId,
      categories: {
        for (final MapEntry(key: id, value: own) in categories.entries)
          if (spaceId == null || id == spaceId)
            for (final category in own) category.name,
      }.toList(),
    );
  }
}

/// Small cards stand in pairs, everything else has the full width.
class _Cards extends StatelessWidget {
  const _Cards({required this.cards, required this.spacing, required this.builder});

  final List<DashboardCard> cards;
  final DashboardSpacing spacing;
  final Widget Function(DashboardCard card, int place) builder;

  @override
  Widget build(BuildContext context) {
    final gap = switch (spacing) {
      DashboardSpacing.close => 6.0,
      DashboardSpacing.roomy => 20.0,
      _ => 12.0,
    };
    final isWide = MediaQuery.sizeOf(context).width >= 700;
    final rows = <List<Widget>>[];
    List<Widget>? half;
    for (final (place, card) in cards.indexed) {
      final shown = builder(card, place);
      final isSmall = !context.hasLargeText && (isWide ? card.w <= 6 : card.w <= 4 && card.h <= 4);
      if (!isSmall) {
        rows.add([shown]);
      } else if (half == null) {
        rows.add(half = [shown]);
      } else {
        half.add(shown);
        half = null;
      }
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: gap,
      children: [
        for (final row in rows)
          if (row.length == 1 && !identical(row, half))
            row.single
          else
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: gap,
              children: [
                for (final card in row) Expanded(child: card),
                if (row.length == 1) const Spacer(),
              ],
            ),
      ],
    );
  }
}

/// What can be done with a card. Without dragging, so it also works with a screen reader.
class _CardMenu extends StatelessWidget {
  const _CardMenu({
    required this.name,
    required this.onUp,
    required this.onDown,
    required this.onChange,
    required this.onCopy,
    required this.onRemove,
  });

  final String name;

  /// Empty for what cannot be done.
  final VoidCallback? onUp;
  final VoidCallback? onDown;
  final VoidCallback onChange;
  final VoidCallback? onCopy;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    PopupMenuItem<VoidCallback> item(IconData icon, String label, VoidCallback? run) => PopupMenuItem(
      value: run,
      enabled: run != null,
      child: Row(
        spacing: 12,
        children: [
          Icon(icon, size: 16, color: context.colors.muted),
          Flexible(child: Text(label)),
        ],
      ),
    );
    return PopupMenuButton<VoidCallback>(
      tooltip: '${texts.changeCard}: $name',
      icon: const Icon(LucideIcons.ellipsisVertical, size: 16),
      onSelected: (run) => run(),
      itemBuilder: (_) => [
        item(LucideIcons.pencil, texts.change, onChange),
        item(LucideIcons.moveUp, texts.moveUp, onUp),
        item(LucideIcons.moveDown, texts.moveDown, onDown),
        item(LucideIcons.copy, texts.copyLink, onCopy),
        item(LucideIcons.trash2, texts.remove, onRemove),
      ],
    );
  }
}
