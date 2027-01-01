import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';

/// Who pays how much. Each way to split has its own fields, and what comes of it stands below each name.
class ShareEditor extends StatelessWidget {
  const ShareEditor({
    required this.people,
    required this.amount,
    required this.shares,
    required this.onChanged,
    this.ownKey = me,
    super.key,
  });

  final List<Sharer> people;
  final int amount;
  final Shares shares;
  final ValueChanged<Shares> onChanged;

  /// Which of them is whoever is signed in.
  final String? ownKey;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final ways = [
      (ShareWay.equal, texts.equally),
      (ShareWay.exact, texts.byAmount),
      (ShareWay.percent, texts.byPercentage),
      (ShareWay.parts, texts.byShares),
      (ShareWay.adjust, texts.byAdjustment),
    ];
    final (column, hint) = switch (shares.way) {
      ShareWay.equal => ('', texts.equallyHint),
      ShareWay.exact => (texts.amountInRupees, texts.byAmountHint),
      ShareWay.percent => (texts.percentWord, texts.byPercentHint),
      ShareWay.parts => (texts.splitShares, texts.bySharesHint),
      ShareWay.adjust => (texts.moreOrLess, texts.byAdjustmentHint),
    };
    Map<String, int> each = const {};
    String? problem;
    try {
      each = sharesOf(readShares(texts, shares, people, amount), amount);
    } on FormProblem catch (wrong) {
      problem = wrong.text;
    }
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ChoicePills<ShareWay>(
            title: texts.howToSplit,
            options: ways,
            chosen: shares.way,
            onChosen: (way) => onChanged(shares.withWay(way)),
          ),
          const SizedBox(height: 10),
          Text(hint, style: context.styles.bodySmall),
          const SizedBox(height: 4),
          for (final person in people) ...[
            _Person(
              key: ValueKey((shares.way, person.key)),
              name: person.key == ownKey ? texts.you : person.name,
              face: person.name,
              pays: each[person.key] ?? 0,
              field: shares.way == ShareWay.equal
                  ? null
                  : _field(context, person, '$column, ${person.key == ownKey ? texts.you : person.name}'),
              isIn: !shares.out.contains(person.key),
              onToggled: () => onChanged(shares.toggled(person.key)),
            ),
            if (person != people.last) const Divider(),
          ],
          if (problem != null && amount > 0)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Semantics(
                liveRegion: true,
                child: Text(problem, style: context.styles.bodyMedium!.copyWith(color: context.colors.due)),
              ),
            ),
        ],
      ),
    );
  }

  Widget _field(BuildContext context, Sharer person, String label) {
    void change(String text) => onChanged(shares.withText(person.key, text));
    final text = shares.textOf(person.key);
    return Semantics(
      label: label,
      child: shares.way == ShareWay.adjust
          // The keyboard for amounts has no minus.
          ? TextFormField(
              initialValue: text,
              keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(hintText: '0'),
              onChanged: change,
            )
          : MoneyInput(
              text: text,
              decimals: shares.way == ShareWay.parts ? 0 : 2,
              decoration: InputDecoration(hintText: shares.way == ShareWay.parts ? '1' : '0'),
              onChanged: change,
            ),
    );
  }
}

class _Person extends StatelessWidget {
  const _Person({
    required this.name,
    required this.face,
    required this.pays,
    required this.field,
    required this.isIn,
    required this.onToggled,
    super.key,
  });

  final String name;
  final String face;
  final int pays;

  /// Empty for an equal split, where a tap takes someone out.
  final Widget? field;
  final bool isIn;
  final VoidCallback onToggled;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final muted = context.styles.bodySmall;
    final who = Row(
      spacing: 10,
      children: [
        Avatar(face, size: 30),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: context.styles.titleSmall),
              AmountText((show) => '${texts.pays} ${show(pays)}', style: muted),
            ],
          ),
        ),
      ],
    );
    final field = this.field;
    if (field == null) {
      return MergeSemantics(
        child: InkWell(
          onTap: onToggled,
          child: Row(
            children: [
              Expanded(child: who),
              Checkbox(value: isIn, onChanged: (_) => onToggled()),
            ],
          ),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: context.hasLargeText
          ? Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 6, children: [who, field])
          : Row(
              spacing: 10,
              children: [
                Expanded(child: who),
                SizedBox(width: 116, child: field),
              ],
            ),
    );
  }
}
