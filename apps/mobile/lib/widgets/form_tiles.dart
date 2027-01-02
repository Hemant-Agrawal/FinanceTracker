import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/investment_place.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, EntryType, Space, SpaceKind, SpaceRole;

/// The account something is paid from or goes to.
class AccountTile extends StatelessWidget {
  const AccountTile({
    required this.label,
    required this.account,
    required this.accounts,
    required this.onChosen,
    this.isFixed = false,
    this.empty = '',
    super.key,
  });

  final String label;

  /// Nothing until one is chosen. Then it says [empty].
  final Account? account;
  final String empty;
  final List<Account> accounts;
  final bool isFixed;
  final ValueChanged<String> onChosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    Widget picture(Account account) {
      final look = lookOf(texts, account);
      return IconTile(icon: look.icon, tint: look.tint);
    }

    return ChoiceTile(
      icon: switch (account) {
        final account? => picture(account),
        _ => const IconTile(icon: LucideIcons.landmark, tint: 0),
      },
      label: label,
      value: account?.name ?? empty,
      onTap: isFixed
          ? null
          : () async {
              final chosen = await chooseFrom<String>(
                context,
                title: label,
                chosen: account?.id,
                choices: [
                  for (final account in accounts)
                    Choice(
                      value: account.id,
                      icon: picture(account),
                      title: account.name,
                      about:
                          '${account is NewAccount ? texts.newPlace : lookOf(texts, account).label}, ${spaceTitle(texts, account.spaceName)}',
                      trailing: Amount(account.balance, foreign: account.foreign?.plain, format: AmountFormat.total),
                    ),
                ],
              );
              if (chosen != null) onChosen(chosen);
            },
    );
  }
}

/// The category of a payment. Empty until one is chosen.
class CategoryTile extends ConsumerWidget {
  const CategoryTile({
    required this.spaceId,
    required this.type,
    required this.chosen,
    required this.onChosen,
    super.key,
  });

  final String spaceId;
  final EntryType type;
  final String? chosen;
  final ValueChanged<String> onChosen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final categories = ref.watch(categoriesProvider(spaceId));
    if (categories.hasError && !categories.hasValue) {
      return Problem(
        text: failureText(texts, categories.error!),
        onRetry: () => ref.invalidate(categoriesProvider(spaceId)),
      );
    }
    final names = type == EntryType.income ? categories.value?.income : categories.value?.expense;
    return ChoiceTile(
      icon: chosen == null
          ? const IconTile(icon: LucideIcons.tag, tint: 0)
          : CategoryIcon(name: chosen!, spaceId: spaceId),
      label: texts.category,
      value: chosen == null ? texts.categoryQuestion : categoryTitle(texts, chosen!),
      onTap: names == null
          ? null
          : () async {
              final name = await chooseFrom<String>(
                context,
                title: texts.category,
                chosen: chosen,
                choices: [
                  // One that is hidden by now is only offered to what already has it.
                  for (final name in {...names, ?chosen})
                    Choice(
                      value: name,
                      icon: CategoryIcon(name: name, spaceId: spaceId),
                      title: categoryTitle(texts, name),
                    ),
                ],
              );
              if (name != null) onChosen(name);
            },
    );
  }
}

/// A day, written out in full. With [onCleared], it can also be empty.
class DayTile extends StatelessWidget {
  const DayTile({
    required this.label,
    required this.day,
    required this.onChosen,
    this.onCleared,
    this.empty,
    this.last,
    super.key,
  });

  final String label;
  final Day? day;
  final ValueChanged<Day> onChosen;
  final VoidCallback? onCleared;

  /// What is said without a day.
  final String? empty;

  /// The last day that makes sense, such as today for what has happened. Empty for no limit.
  final Day? last;

  Future<void> _choose(BuildContext context) async {
    final now = DateTime.now();
    final chosen = await showDatePicker(
      context: context,
      initialDate: (day ?? Day.today()).forCalendar,
      firstDate: DateTime(1900),
      lastDate: last?.forCalendar ?? DateTime(now.year + 60, now.month, now.day, 12),
    );
    if (chosen != null) onChosen(Day.of(chosen));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final full = day?.full(texts.localeName);
    final tile = ChoiceTile(
      icon: const IconTile(icon: LucideIcons.calendar, tint: 0),
      label: label,
      value: day == Day.today() ? '${texts.today}, $full' : full ?? empty ?? '',
      onTap: () => _choose(context),
    );
    if (onCleared == null || day == null) return tile;
    return Row(
      children: [
        Expanded(child: tile),
        IconButton(tooltip: texts.remove, icon: const Icon(LucideIcons.x, size: 18), onPressed: onCleared),
      ],
    );
  }
}

/// One of a few choices that are only words.
class OptionTile<T> extends StatelessWidget {
  const OptionTile({
    required this.icon,
    required this.label,
    required this.chosen,
    required this.options,
    required this.onChosen,
    super.key,
  });

  final Widget icon;
  final String label;
  final T chosen;
  final List<(T, String)> options;
  final ValueChanged<T> onChosen;

  @override
  Widget build(BuildContext context) => ChoiceTile(
    icon: icon,
    label: label,
    value: options.where((option) => option.$1 == chosen).firstOrNull?.$2 ?? '',
    onTap: () async {
      // By its place, because nothing chosen and the choice of nothing would look the same.
      final index = await chooseFrom<int>(
        context,
        title: label,
        chosen: options.indexWhere((option) => option.$1 == chosen),
        choices: [for (final (index, option) in options.indexed) Choice(value: index, icon: icon, title: option.$2)],
      );
      if (index != null) onChosen(options[index].$1);
    },
  );
}

/// The spaces someone may change something in. A group for splitting holds nothing but what is split.
List<Space> editableSpaces(WidgetRef ref) => [
  for (final space in ref.read(signedInProvider).me.spaces)
    if (space.role != SpaceRole.viewer && space.kind != SpaceKind.group) space,
];

/// Just for this person, or for a family. Nothing for someone with a single space.
class SpaceTile extends StatelessWidget {
  const SpaceTile({required this.label, required this.spaces, required this.chosen, required this.onChosen, super.key});

  final String label;
  final List<Space> spaces;
  final String chosen;
  final ValueChanged<String> onChosen;

  static IconTile _icon(Space? space) =>
      IconTile(icon: space?.kind == SpaceKind.family ? LucideIcons.house : LucideIcons.userRound, tint: 0);

  static String _title(Texts texts, Space? space) =>
      space?.kind == SpaceKind.private ? texts.justMe : space?.name ?? '';

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (spaces.length < 2) return const SizedBox.shrink();
    final now = spaces.where((space) => space.id == chosen).firstOrNull;
    return ChoiceTile(
      icon: _icon(now),
      label: label,
      value: _title(texts, now),
      onTap: () async {
        final id = await chooseFrom<String>(
          context,
          title: label,
          chosen: chosen,
          choices: [
            for (final space in spaces) Choice(value: space.id, icon: _icon(space), title: _title(texts, space)),
          ],
        );
        if (id != null) onChosen(id);
      },
    );
  }
}
