import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/settle_form.dart';
import 'package:richebutler/pages/shared_entry_sheet.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_people_page.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/split_parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Debt, OwnMoneyState, SharedEntry, SharedEntryKind, SplitGroupDetail;

extension GroupNames on SplitGroupDetail {
  String nameOf(Texts texts, String personId) =>
      personId == me ? texts.you : people.where((person) => person.id == personId).firstOrNull?.name ?? texts.someone;

  /// Such as "Priya paid you".
  String paymentText(Texts texts, SharedEntry payment) {
    final toId = payment.shares.firstOrNull?.personId ?? '';
    final (from, to) = (nameOf(texts, payment.paidById), nameOf(texts, toId));
    if (payment.paidById == me) return texts.youPaidTo(to);
    return toId == me ? texts.paidYou(from) : texts.paidTo(from, to);
  }
}

/// One group: who owes whom, and everything that was split.
class SplitGroupPage extends ConsumerStatefulWidget {
  const SplitGroupPage(this.groupId, {required this.name, super.key});

  final String groupId;

  /// What it is called until it has loaded.
  final String name;

  @override
  ConsumerState<SplitGroupPage> createState() => _SplitGroupPageState();
}

class _SplitGroupPageState extends ConsumerState<SplitGroupPage> {
  int _pages = 1;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = groupProvider(widget.groupId);
    final group = ref.watch(provider);
    final pages = [for (var page = 1; page <= _pages; page++) ref.watch(sharedEntriesProvider((widget.groupId, page)))];
    final entries = [for (final page in pages) ...?page.value?.rows];
    final pageError = pages.map((page) => page.error).nonNulls.firstOrNull;
    final total = pages.first.value?.total;
    final detail = group.value;
    return SectionPage(
      title: detail?.name ?? widget.name,
      error: detail == null ? null : group.error,
      onRefresh: () {
        ref.invalidate(sharedEntriesProvider);
        return ref.refresh(provider.future);
      },
      action: detail == null
          ? null
          : IconButton(
              tooltip: texts.peopleIn(detail.name),
              icon: const Icon(LucideIcons.users, size: 20),
              onPressed: () => openPage(context, SplitPeoplePage(detail.id, name: detail.name)),
            ),
      children: [
        if (detail != null) ...[
          _Top(detail),
          if (detail.people.any((person) => person.balance != 0))
            Section(
              title: texts.whereEveryoneStands,
              children: [
                BalanceBars(
                  gets: texts.getsBack,
                  pays: texts.hasToPay,
                  items: [
                    for (final person in detail.people)
                      if (person.balance != 0)
                        (name: detail.nameOf(texts, person.id), face: person.name, value: person.balance),
                  ],
                ),
              ],
            ),
          ..._todo(texts, detail, entries),
          if (total == 0)
            Panel(
              child: Message(
                icon: LucideIcons.receipt,
                title: texts.noExpenses,
                text: detail.people.length < 2 ? texts.addOthersFirst : texts.addWhatPaid,
              ),
            ),
          ..._months(texts, detail, entries),
          if (pageError != null)
            Problem(text: failureText(texts, pageError), onRetry: () => ref.invalidate(sharedEntriesProvider))
          else if (total == null)
            const Skeleton(height: 240)
          else if (entries.length < total)
            LoadMore(isLoading: pages.last.isLoading, onPressed: () => setState(() => _pages++)),
        ] else if (group.hasError)
          Problem(text: failureText(texts, group.error!), onRetry: () => ref.invalidate(provider))
        else
          const Skeleton(height: 320),
      ],
    );
  }

  /// Shared money that is not in an own account yet.
  List<Widget> _todo(Texts texts, SplitGroupDetail group, List<SharedEntry> entries) {
    final todo = [
      for (final entry in entries)
        if (entry.money == OwnMoneyState.todo) entry,
    ];
    final first = todo.firstOrNull;
    if (first == null) return const [];
    final text = first.kind == SharedEntryKind.payment
        ? group.paymentText(texts, first)
        : texts.youPaidFor(first.description);
    return [
      Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            Row(
              spacing: 12,
              children: [
                Icon(LucideIcons.circleQuestionMark, size: 18, color: context.colors.due),
                Expanded(
                  child: Text(
                    texts.whichAccountWas(todo.length == 1 ? '$text.' : texts.andMore(text, '${todo.length - 1}')),
                    style: context.styles.bodyMedium,
                  ),
                ),
              ],
            ),
            OutlinedButton(
              onPressed: () => showSharedEntry(context, group: group, entry: first),
              child: Text(texts.chooseAccountAction),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _months(Texts texts, SplitGroupDetail group, List<SharedEntry> entries) {
    final months = <Day, List<SharedEntry>>{};
    for (final entry in entries) {
      (months[Day(entry.date).startOfMonth] ??= []).add(entry);
    }
    return [
      for (final MapEntry(key: month, value: items) in months.entries)
        Section(
          title: month.month(texts.localeName),
          children: [for (final entry in items) _EntryRow(entry, group: group)],
        ),
    ];
  }
}

/// A button for the next page of a list.
class LoadMore extends StatelessWidget {
  const LoadMore({required this.isLoading, required this.onPressed, super.key});

  final bool isLoading;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return OutlinedButton(
      onPressed: isLoading ? null : onPressed,
      child: Text(isLoading ? texts.loading : texts.loadMore),
    );
  }
}

/// Where whoever is signed in stands, and who has to pay whom.
class _Top extends StatelessWidget {
  const _Top(this.group);

  final SplitGroupDetail group;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final mine = group.people.where((person) => person.id == group.me).firstOrNull?.balance ?? 0;
    final isAlone = group.people.length < 2;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            mine == 0
                ? texts.betweenYouAndOthers
                : mine > 0
                ? texts.youAreOwed
                : texts.youOwe,
            style: context.styles.bodyMedium!.copyWith(color: colors.muted),
          ),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: mine == 0
                ? Text(texts.allSettled, style: context.styles.headlineMedium)
                : HeroAmount(mine.abs(), color: mine > 0 ? colors.gain : colors.loss),
          ),
          const SizedBox(height: 6),
          MergeSemantics(
            child: InkWell(
              borderRadius: BorderRadius.circular(Sizes.control),
              onTap: () => openPage(context, SplitPeoplePage(group.id, name: group.name)),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(
                  children: [
                    if (!context.hasLargeText) ...[
                      AvatarStack([for (final person in group.people) person.name]),
                      const SizedBox(width: 12),
                    ],
                    Expanded(
                      child: Text(
                        isAlone ? texts.addPeople : '${group.people.length} ${texts.peopleWord}',
                        style: context.styles.titleSmall,
                      ),
                    ),
                    Icon(LucideIcons.chevronRight, size: 16, color: colors.muted),
                  ],
                ),
              ),
            ),
          ),
          if (group.canEdit) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                FilledButton.icon(
                  onPressed: isAlone ? null : () => openForm<void>(context, SplitForm(groupId: group.id)),
                  icon: const Icon(LucideIcons.plus, size: 16),
                  label: Text(texts.addExpense),
                ),
                OutlinedButton.icon(
                  onPressed: isAlone ? null : () => openForm<void>(context, SettleForm(group)),
                  icon: const Icon(LucideIcons.handCoins, size: 16),
                  label: Text(texts.settleUp),
                ),
              ],
            ),
          ],
          if (group.debts.isNotEmpty) ...[
            const SizedBox(height: 12),
            for (final debt in group.debts) ...[const Divider(), _DebtRow(debt, group: group)],
          ],
        ],
      ),
    );
  }
}

class _DebtRow extends StatelessWidget {
  const _DebtRow(this.debt, {required this.group});

  final Debt debt;
  final SplitGroupDetail group;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final (from, to) = (group.nameOf(texts, debt.from), group.nameOf(texts, debt.to));
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: WithEnd(
        end: group.canEdit
            ? OutlinedButton(
                onPressed: () => openForm<void>(context, SettleForm(group, debt: debt)),
                child: Text(texts.paidAction, semanticsLabel: texts.notePaymentFrom(from, to)),
              )
            : const SizedBox.shrink(),
        child: Row(
          spacing: 10,
          children: [
            Avatar(group.people.where((person) => person.id == debt.from).firstOrNull?.name ?? from, size: 26),
            Expanded(
              child: AmountText(
                (show) => debt.from == group.me
                    ? texts.youOweAmount(to, show(debt.amount))
                    : debt.to == group.me
                    ? texts.owesYouAmount(from, show(debt.amount))
                    : texts.owesAmount(from, to, show(debt.amount)),
                style: context.styles.bodyMedium,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EntryRow extends StatelessWidget {
  const _EntryRow(this.entry, {required this.group});

  final SharedEntry entry;
  final SplitGroupDetail group;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final small = context.styles.bodySmall;
    final day = Day(entry.date).short(texts.localeName);
    final isPayment = entry.kind == SharedEntryKind.payment;
    final own = entry.shares.where((share) => share.personId == group.me).firstOrNull?.amount ?? 0;
    final paidByMe = entry.paidById == group.me;
    // What this one expense changed between this person and the others.
    final effect = (paidByMe ? entry.amount : 0) - own;
    return SharedRow(
      category: isPayment ? null : entry.category,
      title: isPayment ? group.paymentText(texts, entry) : entry.description,
      about: isPayment
          ? Text(day, style: small)
          : AmountText(
              (show) =>
                  '$day, ${paidByMe ? texts.youPaidAmount(show(entry.amount)) : texts.namePaidAmount(group.nameOf(texts, entry.paidById), show(entry.amount))}',
              style: small,
            ),
      end: isPayment
          ? Amount(entry.amount, style: context.styles.titleSmall)
          : effect == 0
          ? Text(own > 0 ? texts.onlyYours : texts.notForYou, style: small)
          : ColoredStanding(words: effect > 0 ? texts.youLent : texts.youBorrowed, amount: effect),
      onTap: () => showSharedEntry(context, group: group, entry: entry),
    );
  }
}

/// One shared expense, or a payment between two people.
class SharedRow extends ConsumerWidget {
  const SharedRow({
    required this.category,
    required this.title,
    required this.about,
    required this.end,
    this.onTap,
    super.key,
  });

  /// Empty for a payment.
  final String? category;
  final String title;
  final Widget about;
  final Widget end;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        spacing: 12,
        children: [
          switch (category) {
            null => const IconTile(icon: LucideIcons.handCoins, tint: 1),
            final name => CategoryIcon(name: name, spaceId: ownSpaceOf(ref)),
          },
          Expanded(
            child: WithEnd(
              end: end,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
                  about,
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
