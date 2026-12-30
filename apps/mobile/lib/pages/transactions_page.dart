import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/transaction_row.dart';

class TransactionsPage extends StatelessWidget {
  const TransactionsPage({super.key});

  @override
  Widget build(BuildContext context) => TransactionList(
    header: Semantics(header: true, child: Text(Texts.of(context).transactions, style: context.styles.titleLarge)),
  );
}

/// Every transaction, or those of one account, newest first. The next page comes by itself while someone scrolls.
class TransactionList extends ConsumerWidget {
  const TransactionList({this.accountId, this.header, super.key});

  final String? accountId;
  final Widget? header;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final provider = transactionsProvider(accountId);
    final list = ref.watch(provider);
    final loaded = list.value;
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
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            if (header != null)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(Sizes.side, Sizes.side, Sizes.side, Sizes.gap),
                sliver: SliverToBoxAdapter(child: header),
              ),
            if (loaded != null && loaded.rows.isNotEmpty) ...[
              DecoratedSliver(
                decoration: BoxDecoration(
                  color: context.colors.surface,
                  border: Border.symmetric(horizontal: BorderSide(color: context.colors.line)),
                ),
                sliver: SliverList.separated(
                  itemCount: loaded.rows.length,
                  separatorBuilder: (_, _) => const Divider(),
                  itemBuilder: (_, index) => Material(
                    type: MaterialType.transparency,
                    child: TransactionRow(loaded.rows[index], accountId: accountId),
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
                    : const SizedBox(height: 24),
              ),
            ] else
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
                sliver: SliverToBoxAdapter(
                  child: loaded != null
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
