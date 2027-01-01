import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/services/history_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/history_words.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Change, ChangedVia, HistoryItem;

/// Who changed what, newest first. More comes by itself while someone scrolls.
class HistoryList extends ConsumerStatefulWidget {
  const HistoryList(this.filter, {this.showsSpace = false, super.key});

  final HistoryFilter filter;

  /// Where lines of several spaces stand together.
  final bool showsSpace;

  @override
  ConsumerState<HistoryList> createState() => _HistoryListState();
}

class _HistoryListState extends ConsumerState<HistoryList> {
  /// Stays, paler, until the lines of another search are there.
  LoadedHistory? _last;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = historyProvider(widget.filter);
    final history = ref.watch(provider);
    if (history.hasValue) _last = history.value;
    final loaded = history.value ?? (history.isLoading ? _last : null);
    final isOld = loaded != null && !history.hasValue;
    return RefreshIndicator(
      onRefresh: () => quietly(() => ref.refresh(provider.future)),
      child: NotificationListener<Notification>(
        onNotification: (notification) {
          final metrics = switch (notification) {
            ScrollNotification(:final metrics) || ScrollMetricsNotification(:final metrics) => metrics,
            _ => null,
          };
          if (metrics != null && metrics.axis == Axis.vertical && metrics.extentAfter < 600) {
            // A failed page waits for a tap, or it would be asked for again with every move of the finger.
            if (history.value?.moreFailure == null) ref.read(provider.notifier).loadMore();
          }
          return false;
        },
        child: CustomScrollView(
          // Another search starts at the top.
          key: ObjectKey(loaded),
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            if (loaded != null && history.hasError)
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
                sliver: SliverToBoxAdapter(child: Outdated(history.error!)),
              ),
            if (loaded != null && loaded.rows.isNotEmpty) ...[
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
                  child: Text(
                    loaded.total == 1 ? texts.oneChange : texts.manyChanges('${loaded.total}'),
                    style: context.styles.bodySmall,
                  ),
                ),
              ),
              DecoratedSliver(
                decoration: BoxDecoration(
                  color: context.colors.surface,
                  border: Border.symmetric(horizontal: BorderSide(color: context.colors.line)),
                ),
                sliver: SliverOpacity(
                  opacity: isOld ? 0.5 : 1,
                  sliver: SliverList.separated(
                    itemCount: loaded.rows.length,
                    separatorBuilder: (_, _) => const Divider(),
                    itemBuilder: (_, index) => _Line(loaded.rows[index], showsSpace: widget.showsSpace),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: loaded.moreFailure != null
                    ? Problem(
                        text: failureText(texts, loaded.moreFailure!),
                        onRetry: () => ref.read(provider.notifier).loadMore(),
                      )
                    : SizedBox(
                        height: loaded.hasMore ? 84 : 24,
                        child: loaded.isLoadingMore
                            ? Center(child: CircularProgressIndicator(semanticsLabel: texts.loading))
                            : null,
                      ),
              ),
            ] else
              SliverPadding(
                padding: const EdgeInsets.all(Sizes.side),
                sliver: SliverToBoxAdapter(
                  child: loaded != null
                      ? Panel(
                          child: widget.filter.isEmpty
                              ? Message(icon: LucideIcons.history, title: texts.nothingHere, text: texts.historyEmpty)
                              : Message(
                                  icon: LucideIcons.searchX,
                                  title: texts.nothingFound,
                                  text: texts.noMatchesText,
                                ),
                        )
                      : history.hasError
                      ? Problem(text: failureText(texts, history.error!), onRetry: () => ref.invalidate(provider))
                      : const Skeleton(height: 240),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Line extends ConsumerWidget {
  const _Line(this.item, {required this.showsSpace});

  final HistoryItem item;
  final bool showsSpace;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final HistoryItem(:name, :count, :changes, :spaceName) = item;
    final about = [
      item.who ?? texts.theServer,
      ?switch (item.via) {
        ChangedVia.ai => texts.viaAi,
        ChangedVia.api => texts.viaApi,
        ChangedVia.cli => texts.viaCli,
        _ => null,
      },
      if (showsSpace && spaceName != null) spaceTitle(texts, spaceName),
      momentText(item.at, texts.localeName),
    ];
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          Text.rich(
            TextSpan(
              children: [
                TextSpan(
                  text: sentenceOf(texts, item),
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                if (name != null)
                  TextSpan(
                    text:
                        ' · ${name == 'All spending' ? texts.allSpending : categoryTitle(texts, fixedName(texts, name))}',
                  ),
                if (count != null) TextSpan(text: ' · $count'),
              ],
            ),
            style: context.styles.bodyMedium,
          ),
          for (final change in changes) _ChangeLine(change),
          Text(about.join(' · '), style: context.styles.bodySmall),
        ],
      ),
    );
  }
}

class _ChangeLine extends ConsumerWidget {
  const _ChangeLine(this.change);

  final Change change;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final (:label, :from, :to) = describeChange(
      texts,
      change,
      hidesAmounts: ref.watch(lookProvider.select((look) => look.hidesAmounts)),
    );
    final muted = TextStyle(color: context.colors.muted);
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: '$label: ', style: muted),
          if (to == null)
            TextSpan(text: texts.changedWord)
          else ...[
            TextSpan(
              text: from,
              style: muted.copyWith(decoration: TextDecoration.lineThrough),
            ),
            WidgetSpan(
              alignment: PlaceholderAlignment.middle,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Icon(
                  LucideIcons.arrowRight,
                  size: 12,
                  color: context.colors.muted,
                  semanticLabel: texts.changedTo,
                ),
              ),
            ),
            TextSpan(text: to),
          ],
        ],
      ),
      style: context.styles.bodySmall!.copyWith(color: context.colors.ink),
    );
  }
}
