import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/settle_form.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/split_parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Friend, FriendEntry, SharedEntryKind, SpaceRole, SplitGroup;

/// One friend over all groups: what is open, where, and what the two paid for each other.
class SplitFriendPage extends ConsumerStatefulWidget {
  const SplitFriendPage(this.friendKey, {required this.name, super.key});

  final String friendKey;
  final String name;

  @override
  ConsumerState<SplitFriendPage> createState() => _SplitFriendPageState();
}

class _SplitFriendPageState extends ConsumerState<SplitFriendPage> {
  int _pages = 1;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final name = widget.name;
    final friends = ref.watch(friendsProvider);
    final friend = friends.value?.where((friend) => friend.key == widget.friendKey).firstOrNull;
    final pages = [for (var page = 1; page <= _pages; page++) ref.watch(betweenProvider((widget.friendKey, page)))];
    final entries = [for (final page in pages) ...?page.value?.rows];
    final total = pages.first.value?.total;
    final error = friends.error ?? pages.map((page) => page.error).nonNulls.firstOrNull;
    final months = <Day, List<FriendEntry>>{};
    for (final entry in entries) {
      (months[Day(entry.date).startOfMonth] ??= []).add(entry);
    }
    void retry() => ref
      ..invalidate(friendsProvider)
      ..invalidate(betweenProvider);
    return SectionPage(
      title: name,
      onRefresh: () {
        ref.invalidate(betweenProvider);
        return ref.refresh(friendsProvider.future);
      },
      children: [
        if (friend != null) ...[_Top(friend), _Groups(friend)],
        if (months.isNotEmpty) ?_PaidForEachOther.of(months, name: name),
        if (error != null)
          Problem(text: failureText(texts, error), onRetry: retry)
        else if (total == null)
          const Skeleton(height: 320)
        else if (total == 0)
          Panel(
            child: Message(icon: LucideIcons.receipt, title: texts.nothingBetween, text: texts.nothingBetweenText),
          ),
        for (final MapEntry(key: month, value: items) in months.entries)
          Section(title: month.month(texts.localeName), children: [for (final entry in items) _row(texts, entry)]),
        if (total != null && entries.length < total)
          LoadMore(isLoading: pages.last.isLoading, onPressed: () => setState(() => _pages++)),
        if (entries.isNotEmpty) Text(texts.fewPayments, style: context.styles.bodySmall),
      ],
    );
  }

  Widget _row(Texts texts, FriendEntry entry) {
    final small = context.styles.bodySmall;
    final about = '${Day(entry.date).short(texts.localeName)}, ${entry.group.name}';
    if (entry.kind == SharedEntryKind.payment) {
      return SharedRow(
        category: null,
        title: entry.paidByMe ? texts.youPaidTo(widget.name) : texts.paidYou(widget.name),
        about: Text(about, style: small),
        end: Amount(entry.amount, style: context.styles.titleSmall),
      );
    }
    return SharedRow(
      category: entry.category,
      title: entry.description,
      about: AmountText(
        (show) =>
            '$about, ${entry.paidByMe ? texts.youPaidAmount(show(entry.amount)) : texts.namePaidAmount(widget.name, show(entry.amount))}',
        style: small,
      ),
      end: ColoredStanding(words: entry.effect > 0 ? texts.youLent : texts.youBorrowed, amount: entry.effect),
    );
  }
}

SplitFriend _asFriend(Friend friend) => SplitFriend(key: friend.key, name: friend.name, userId: friend.userId);

class _Top extends StatelessWidget {
  const _Top(this.friend);

  final Friend friend;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final balance = friend.balance;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            balance == 0
                ? texts.betweenTwo
                : balance > 0
                ? texts.owesYou
                : texts.youOwe,
            style: context.styles.bodyMedium!.copyWith(color: colors.muted),
          ),
          if (balance == 0)
            Text(
              friend.groups.any((group) => group.balance != 0) ? texts.even : texts.allSettled,
              style: context.styles.headlineMedium,
            )
          else
            HeroAmount(balance.abs(), color: balance > 0 ? colors.gain : colors.loss),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: () => openForm<void>(context, SplitForm(friends: [_asFriend(friend)])),
            icon: const Icon(LucideIcons.plus, size: 16),
            label: Text(texts.splitExpense),
          ),
        ],
      ),
    );
  }
}

class _Groups extends ConsumerWidget {
  const _Groups(this.friend);

  final Friend friend;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final viewed = {
      for (final group in ref.watch(groupsProvider).value ?? const <SplitGroup>[])
        if (group.role == SpaceRole.viewer) group.id,
    };
    return Section(
      title: texts.groupsWith(friend.name),
      children: [
        for (final group in friend.groups)
          InkWell(
            onTap: () => openPage(context, SplitGroupPage(group.id, name: group.name)),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
              child: Row(
                spacing: 12,
                children: [
                  GroupTile(group.name),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 6,
                      children: [
                        WithEnd(
                          end: Standing(balance: group.balance, owed: texts.owesYou),
                          child: Text(group.name, style: context.styles.titleSmall),
                        ),
                        if (group.balance != 0 && !viewed.contains(group.id))
                          OutlinedButton.icon(
                            onPressed: () =>
                                openForm<void>(context, SettleWithFriend(group.id, friend: _asFriend(friend))),
                            icon: const Icon(LucideIcons.handCoins, size: 16),
                            label: Text(texts.settleUp, semanticsLabel: texts.settleUpIn(group.name)),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// How much went back and forth in the last months. Only for what is loaded.
class _PaidForEachOther extends StatelessWidget {
  const _PaidForEachOther(this.months, {required this.name});

  static const _shown = 6;

  /// Nothing when the two only paid each other back.
  static Widget? of(Map<Day, List<FriendEntry>> entries, {required String name}) {
    final months = <({Day month, int mine, int theirs})>[];
    for (final MapEntry(key: month, value: items) in entries.entries) {
      var (mine, theirs) = (0, 0);
      for (final item in items) {
        if (item.kind == SharedEntryKind.payment) continue;
        item.paidByMe ? mine += item.effect : theirs -= item.effect;
      }
      if (mine + theirs > 0) months.add((month: month, mine: mine, theirs: theirs));
    }
    return months.isEmpty ? null : _PaidForEachOther(months.take(_shown).toList(), name: name);
  }

  final List<({Day month, int mine, int theirs})> months;
  final String name;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final most = months.fold(1, (most, month) => max(most, max(month.mine, month.theirs)));
    Widget bar(String label, int value, Color color) => MergeSemantics(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 4,
        children: [
          WithEnd(
            end: Amount(value, style: context.styles.bodyMedium),
            child: Text(label, style: context.styles.bodySmall),
          ),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: FractionallySizedBox(
              widthFactor: value / most,
              child: Container(
                height: 8,
                decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(4)),
              ),
            ),
          ),
        ],
      ),
    );
    return Section(
      title: texts.paidForEachOther,
      children: [
        for (final month in months)
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                Text(month.month.month(texts.localeName), style: context.styles.titleSmall),
                if (month.mine > 0) bar(texts.youPaidFor(name), month.mine, colors.gain),
                if (month.theirs > 0) bar(texts.paidForYou(name), month.theirs, colors.loss),
              ],
            ),
          ),
      ],
    );
  }
}
