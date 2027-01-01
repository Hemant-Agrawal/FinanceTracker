import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/category_icon.dart' show tintNumber;
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/parts.dart';

/// The first letter of a group, on the color its name has everywhere.
class GroupTile extends StatelessWidget {
  const GroupTile(this.name, {super.key});

  final String name;

  @override
  Widget build(BuildContext context) {
    final (background, foreground) = context.colors.tints[tintNumber(name)];
    return ExcludeSemantics(
      child: Container(
        width: 36,
        height: 36,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(Sizes.control)),
        child: Text(
          name.trim().characters.take(1).toString().toUpperCase(),
          textScaler: TextScaler.noScaling,
          style: context.styles.titleSmall!.copyWith(color: foreground),
        ),
      ),
    );
  }
}

/// The first few faces of a group, one over the other. Their names are said elsewhere.
class AvatarStack extends StatelessWidget {
  const AvatarStack(this.names, {super.key});

  final List<String> names;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [for (final name in names.take(4)) Align(widthFactor: 0.75, child: Avatar(name, size: 26))],
  );
}

/// Where someone stands, in words and a color, so the color is never the only sign.
class Standing extends StatelessWidget {
  const Standing({required this.balance, required this.owed, this.nothing, super.key});

  /// Above zero is money to get.
  final int balance;

  /// What is said when there is money to get, such as "Owes you".
  final String owed;

  /// What is said when nothing is open.
  final String? nothing;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    if (balance == 0) {
      return Text(nothing ?? texts.settled, style: context.styles.bodyMedium!.copyWith(color: colors.muted));
    }
    return ColoredStanding(words: balance > 0 ? owed : texts.youOwe, amount: balance);
  }
}

/// An amount with a word above it, green for money to get and red for money to pay.
class ColoredStanding extends StatelessWidget {
  const ColoredStanding({required this.words, required this.amount, super.key});

  final String words;
  final int amount;

  @override
  Widget build(BuildContext context) {
    final color = amount < 0 ? context.colors.loss : context.colors.gain;
    return Column(
      crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
      children: [
        Text(words, style: context.styles.bodySmall!.copyWith(color: color)),
        Amount(amount.abs(), style: context.styles.titleSmall!.copyWith(color: color)),
      ],
    );
  }
}

/// Who gets and who pays, as bars to both sides of one line. The longest one is the largest amount.
class BalanceBars extends StatelessWidget {
  const BalanceBars({required this.items, required this.gets, required this.pays, super.key});

  /// Above zero is money to get, below zero money to pay.
  /// The face is the real name of someone who is called "You".
  final List<({String name, String face, int value})> items;

  /// What the two sides are called.
  final String gets;
  final String pays;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final most = items.fold(1, (most, item) => max(most, item.value.abs()));
    // With everyone on the same side, that one gets the room of both.
    final hasBoth = items.any((item) => item.value < 0) && items.any((item) => item.value > 0);
    final sorted = [...items]..sort((a, b) => b.value.compareTo(a.value));
    Widget bar(int value, AlignmentGeometry side) => Align(
      alignment: side,
      child: FractionallySizedBox(
        // Also the smallest one can be seen.
        widthFactor: value == 0 ? 0 : max(0.02, value.abs() / most),
        child: Container(
          height: 8,
          decoration: BoxDecoration(
            color: value < 0 ? colors.loss : colors.gain,
            borderRadius: BorderRadius.circular(4),
          ),
        ),
      ),
    );
    return Padding(
      padding: const EdgeInsets.all(Sizes.side),
      child: Column(
        spacing: 14,
        children: [
          for (final item in sorted)
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 6,
              children: [
                WithEnd(
                  end: ColoredStanding(words: item.value < 0 ? pays : gets, amount: item.value),
                  child: Row(
                    spacing: 10,
                    children: [
                      Avatar(item.face, size: 26),
                      Expanded(child: Text(item.name, style: context.styles.bodyMedium)),
                    ],
                  ),
                ),
                if (hasBoth)
                  Row(
                    spacing: 2,
                    children: [
                      Expanded(child: bar(min(0, item.value), Alignment.centerRight)),
                      Container(width: 1, height: 14, color: colors.fieldLine),
                      Expanded(child: bar(max(0, item.value), Alignment.centerLeft)),
                    ],
                  )
                else
                  bar(item.value, AlignmentDirectional.centerStart),
              ],
            ),
        ],
      ),
    );
  }
}

/// Tap people who are known, or type a new name.
class FriendPills extends ConsumerStatefulWidget {
  const FriendPills({required this.chosen, required this.onChanged, super.key});

  final List<SplitFriend> chosen;
  final ValueChanged<List<SplitFriend>> onChanged;

  @override
  ConsumerState<FriendPills> createState() => _FriendPillsState();
}

class _FriendPillsState extends ConsumerState<FriendPills> {
  final _name = TextEditingController();

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  bool _isChosen(SplitFriend friend) => widget.chosen.any((item) => item.key == friend.key);

  void _add(List<SplitFriend> shown) {
    final name = _name.text.trim();
    if (name.isEmpty) return;
    final key = name.toLowerCase();
    final next =
        shown.where((friend) => friend.name.toLowerCase() == key).firstOrNull ?? SplitFriend(key: key, name: name);
    _name.clear();
    if (!_isChosen(next)) widget.onChanged([...widget.chosen, next]);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final known = ref.watch(knownPeopleProvider);
    final shown = [
      ...known,
      for (final friend in widget.chosen)
        if (!known.any((person) => person.key == friend.key)) friend,
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (shown.isNotEmpty)
          Pills(
            children: [
              for (final friend in shown)
                FilterPill(
                  label: friend.name,
                  icon: _isChosen(friend) ? LucideIcons.check : LucideIcons.userRound,
                  isOn: _isChosen(friend),
                  onTap: () => widget.onChanged(
                    _isChosen(friend)
                        ? [
                            for (final item in widget.chosen)
                              if (item.key != friend.key) item,
                          ]
                        : [...widget.chosen, friend],
                  ),
                ),
            ],
          ),
        TextField(
          key: const Key('friend'),
          controller: _name,
          maxLength: 80,
          textCapitalization: TextCapitalization.words,
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _add(shown),
          decoration: InputDecoration(
            labelText: texts.addSomeone,
            counterText: '',
            suffixIcon: IconButton(
              tooltip: texts.add,
              icon: const Icon(LucideIcons.plus, size: 20),
              onPressed: () => _add(shown),
            ),
          ),
        ),
      ],
    );
  }
}
