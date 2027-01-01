import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/review_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/to_check.dart';
import 'package:richebutler/widgets/transaction_filters.dart';
import 'package:richebutler/widgets/transaction_row.dart';

class TransactionsPage extends ConsumerWidget {
  const TransactionsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => LayoutBuilder(
    // A phone held sideways has little room, and even less with its keyboard open.
    builder: (context, size) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Of the whole screen, so nothing jumps under a finger when the keyboard opens.
        if (MediaQuery.sizeOf(context).height > 500)
          Padding(
            padding: const EdgeInsets.fromLTRB(Sizes.side, Sizes.side, Sizes.side, Sizes.gap),
            child: Heading(Texts.of(context).transactions),
          )
        else
          const SizedBox(height: 8),
        SearchBarAndFilters(hasPills: size.maxHeight > 260),
        const Divider(),
        Expanded(
          child: TransactionList(
            hasFilters: true,
            header: switch (ref.watch(reviewCountProvider).value) {
              final count? when count > 0 => ToCheck(count),
              _ => null,
            },
          ),
        ),
      ],
    ),
  );
}

/// Every transaction, or those of one account, newest first. The next page comes by itself while someone scrolls.
class TransactionList extends ConsumerWidget {
  const TransactionList({this.accountId, this.header, this.hasFilters = false, super.key});

  final String? accountId;

  /// Scrolls away with the list.
  final Widget? header;

  /// Shows what the filters above it leave.
  final bool hasFilters;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final provider = transactionsProvider(accountId);
    final list = ref.watch(provider);
    final filter = hasFilters ? ref.watch(filterProvider) : null;
    final last = list.value;
    // Rows of the last search stay, paler, until the new ones are there. When those do not come, they would be wrong.
    final isOld = filter != null && last != null && !identical(last.filter, filter);
    final loaded = isOld && list.hasError && !list.isLoading ? null : last;
    return RefreshIndicator(
      onRefresh: () => quietly(() => ref.refresh(provider.future)),
      // Both kinds: one while it scrolls, and one for a screen that is so high that nothing has to scroll yet.
      child: NotificationListener<Notification>(
        onNotification: (notification) {
          final metrics = switch (notification) {
            ScrollNotification(:final metrics) || ScrollMetricsNotification(:final metrics) => metrics,
            _ => null,
          };
          // A failed page waits for a tap, or it would be asked for again with every move of the finger.
          if (metrics != null && metrics.extentAfter < 600 && loaded?.moreFailure == null) {
            ref.read(provider.notifier).loadMore();
          }
          return false;
        },
        child: CustomScrollView(
          // Another search starts at the top.
          key: hasFilters ? ObjectKey(last?.filter) : null,
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            if (header != null)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(Sizes.side, Sizes.side, Sizes.side, Sizes.gap),
                sliver: SliverToBoxAdapter(child: header),
              ),
            if (isOld && list.isLoading)
              SliverToBoxAdapter(child: LinearProgressIndicator(minHeight: 2, semanticsLabel: texts.loading)),
            if (loaded != null && list.hasError)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, Sizes.gap),
                sliver: SliverToBoxAdapter(child: Outdated(list.error!)),
              ),
            if (loaded != null && loaded.rows.isNotEmpty) ...[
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
                    itemBuilder: (_, index) => Material(
                      type: MaterialType.transparency,
                      child: TransactionRow(loaded.rows[index], accountId: accountId),
                    ),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: loaded.moreFailure != null
                    ? Problem(
                        text: failureText(texts, loaded.moreFailure!),
                        onRetry: () => ref.read(provider.notifier).loadMore(),
                      )
                    : loaded.hasMore
                    // Built even when it is far below the screen, so it only turns while something is loading.
                    ? SizedBox(
                        height: 84,
                        child: loaded.isLoadingMore
                            ? Center(child: CircularProgressIndicator(semanticsLabel: texts.loading))
                            : null,
                      )
                    : SizedBox(height: accountId == null ? 24 : 88),
              ),
            ] else
              SliverPadding(
                padding: EdgeInsets.fromLTRB(Sizes.side, hasFilters ? Sizes.side : 0, Sizes.side, 0),
                sliver: SliverToBoxAdapter(
                  child: loaded != null && !loaded.filter.isEmpty && hasFilters
                      ? Panel(
                          child: Message(
                            icon: LucideIcons.searchX,
                            title: texts.noMatches,
                            text: texts.noMatchesText,
                            action: OutlinedButton(
                              onPressed: () => ref.read(filterProvider.notifier).set(const TransactionFilter()),
                              child: Text(texts.clearSearch),
                            ),
                          ),
                        )
                      : loaded != null
                      ? Panel(
                          child: Message(
                            icon: LucideIcons.walletCards,
                            title: texts.noTransactions,
                            text: texts.noTransactionsText,
                          ),
                        )
                      : list.hasError
                      ? Problem(text: failureText(texts, list.error!), onRetry: () => ref.invalidate(provider))
                      : const Skeleton(height: 400),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
