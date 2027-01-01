import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/review_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountKind, EntryType, MessageDoubt, Transaction, TransactionType, WaitingMessage;

/// What came in by itself and was not sure. One look each, and a rule makes sure it is not asked again.
class ReviewPage extends ConsumerStatefulWidget {
  const ReviewPage({super.key});

  @override
  ConsumerState<ReviewPage> createState() => _ReviewPageState();
}

class _ReviewPageState extends ConsumerState<ReviewPage> with Sending {
  Future<void> _allRight(Texts texts, int total) async {
    final isSure = await confirm(context, title: texts.allRightAsk('$total'), action: texts.allRight);
    if (isSure && mounted) await send(() => ref.read(changesProvider).review((service) => service.confirmAll()));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final unsure = ref.watch(unsureProvider);
    final waiting = ref.watch(waitingMessagesProvider);
    final rows = unsure.value?.rows.where((row) => row.canEdit).toList() ?? const <Transaction>[];
    final total = unsure.value?.total ?? 0;
    final messages = waiting.value ?? const <WaitingMessage>[];
    final held = messages.where((item) => item.doubt != null).toList();
    final unplaced = messages.where((item) => item.doubt == null).toList();
    final failed = (unsure.hasError && !unsure.hasValue) || (waiting.hasError && !waiting.hasValue);
    final isThere = unsure.hasValue && waiting.hasValue;
    return SectionPage(
      title: texts.toCheck,
      error: isThere ? unsure.error ?? waiting.error : null,
      onRefresh: () => Future.wait([
        ref.refresh(unsureProvider.future),
        ref.refresh(waitingMessagesProvider.future),
        ref.refresh(reviewCountProvider.future),
      ]),
      children: [
        if (failure != null) FailureLine(failure),
        if (failed)
          Problem(
            text: failureText(texts, unsure.error ?? waiting.error!),
            onRetry: () => ref
              ..invalidate(unsureProvider)
              ..invalidate(waitingMessagesProvider),
          )
        else if (!isThere)
          const Skeleton(height: 240)
        else if (rows.isEmpty && messages.isEmpty)
          Panel(
            child: Message(icon: LucideIcons.circleCheck, title: texts.nothingToCheck, text: texts.nothingToCheckText),
          ),
        if (held.isNotEmpty)
          Section(
            title: texts.shouldAdd,
            children: [for (final item in held) _Waiting(item, key: ValueKey(item.id))],
          ),
        if (unplaced.isNotEmpty)
          Section(
            title: texts.whichAccountPaid,
            children: [for (final item in unplaced) _Waiting(item, key: ValueKey(item.id))],
          ),
        if (rows.isNotEmpty)
          Section(
            title: total == 1 ? texts.isRight : texts.areRight('$total'),
            action: total > 1
                ? TextButton(onPressed: isBusy ? null : () => _allRight(texts, total), child: Text(texts.allRight))
                : null,
            children: [for (final row in rows) _Unsure(row, key: ValueKey(row.id))],
          ),
      ],
    );
  }
}

/// What it is and how much, above what can be said about it.
class _Asked extends StatelessWidget {
  const _Asked({required this.title, required this.about, required this.amount, required this.children, this.icon});

  final Widget? icon;
  final String title;
  final String about;
  final Widget amount;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            ?icon,
            Expanded(
              child: WithEnd(
                end: amount,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: context.styles.titleSmall),
                    Text(about, style: context.styles.bodySmall),
                  ],
                ),
              ),
            ),
          ],
        ),
        ...children,
      ],
    ),
  );
}

/// A transaction the app was not sure about.
class _Unsure extends ConsumerStatefulWidget {
  const _Unsure(this.row, {super.key});

  final Transaction row;

  @override
  ConsumerState<_Unsure> createState() => _UnsureState();
}

class _UnsureState extends ConsumerState<_Unsure> with Sending {
  late String _category = widget.row.category;
  bool _isAlways = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final row = widget.row;
    final isIncome = row.type == TransactionType.income;
    final hasCategory =
        (isIncome || row.type == TransactionType.expense) && (row.parts ?? const []).isEmpty && row.refundOf == null;
    final name = fixedName(texts, row.description);
    final bankText = row.bankText == row.description ? null : row.bankText;
    return _Asked(
      icon: hasCategory ? null : EntryIcon(row),
      title: name,
      about: [
        Day(row.date).short(texts.localeName),
        accountOf(texts, row),
        if (bankText != null) '“$bankText”',
      ].join(', '),
      amount: TransactionAmount(row, style: context.styles.titleSmall),
      children: [
        if (hasCategory) ...[
          CategoryTile(
            spaceId: row.spaceId,
            type: isIncome ? EntryType.income : EntryType.expense,
            chosen: _category,
            onChosen: (name) => setState(() => _category = name),
          ),
          CheckboxListTile(
            value: _isAlways,
            onChanged: (value) => setState(() => _isAlways = value ?? false),
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            dense: true,
            title: Text(
              texts.alwaysPut(row.description, categoryTitle(texts, _category)),
              style: context.styles.bodyMedium,
            ),
          ),
        ],
        FailureLine(failure),
        Align(
          alignment: AlignmentDirectional.centerEnd,
          child: FilledButton.icon(
            onPressed: isBusy
                ? null
                : () => send(
                    () => ref
                        .read(changesProvider)
                        .review(
                          (service) => service.confirm(
                            row.id,
                            category: hasCategory ? _category : null,
                            always: hasCategory && _isAlways ? row.description : null,
                          ),
                        ),
                  ),
            icon: const Icon(LucideIcons.check, size: 16),
            label: Text(texts.right, semanticsLabel: texts.rightNamed(name)),
          ),
        ),
      ],
    );
  }
}

/// A payment from a message of the bank that is not added yet.
class _Waiting extends ConsumerStatefulWidget {
  const _Waiting(this.item, {super.key});

  final WaitingMessage item;

  @override
  ConsumerState<_Waiting> createState() => _WaitingState();
}

class _WaitingState extends ConsumerState<_Waiting> with Sending {
  late String? _accountId = widget.item.accountId;

  static const _kinds = {AccountKind.bank, AccountKind.card, AccountKind.cash, AccountKind.other};

  /// Banks only write about rupees.
  static bool _fits(Account account) =>
      account.canEdit && account.foreign == null && account.holds == null && _kinds.contains(account.kind);

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final accounts = ref.watch(accountsProvider);
    final usable = accounts.value?.where(_fits).toList() ?? const <Account>[];
    final chosen = usable.where((account) => account.id == _accountId).firstOrNull;
    final doubt = switch (item.doubt) {
      MessageDoubt.sender => texts.doubtSender,
      MessageDoubt.repeat => texts.doubtRepeat,
      MessageDoubt.large => texts.doubtLarge,
      _ => null,
    };
    return _Asked(
      title: item.payee,
      about: [
        Day(item.date).short(texts.localeName),
        if (item.ending case final ending?) texts.endingIs(ending) else texts.noAccountNamed,
      ].join(', '),
      amount: Amount(item.amount, format: AmountFormat.signed, style: context.styles.titleSmall),
      children: [
        if (doubt != null)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Padding(
                padding: const EdgeInsets.only(top: 2),
                child: Icon(LucideIcons.triangleAlert, size: 16, color: context.colors.due),
              ),
              Expanded(child: Text(doubt, style: context.styles.bodyMedium)),
            ],
          ),
        AccountTile(
          label: texts.account,
          empty: texts.chooseTheAccount,
          account: chosen,
          accounts: usable,
          isFixed: usable.isEmpty,
          onChosen: (id) => setState(() => _accountId = id),
        ),
        if (item.ending != null && chosen != null && chosen.id != item.accountId)
          Text(texts.goThere(item.ending!), style: context.styles.bodySmall),
        FailureLine(failure ?? (accounts.hasValue ? null : accounts.error)),
        Wrap(
          alignment: WrapAlignment.end,
          spacing: 8,
          runSpacing: 8,
          children: [
            OutlinedButton(
              onPressed: isBusy
                  ? null
                  : () => send(() => ref.read(changesProvider).review((service) => service.ignore(item.id))),
              child: Text(texts.leaveOut),
            ),
            FilledButton(
              onPressed: isBusy || chosen == null
                  ? null
                  : () => send(() => ref.read(changesProvider).review((service) => service.place(item.id, chosen.id))),
              child: Text(doubt == null ? texts.save : texts.addIt),
            ),
          ],
        ),
      ],
    );
  }
}
