import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';

/// A gain or loss, with its share of the cost.
class Gain extends ConsumerWidget {
  const Gain({required this.gain, required this.invested, this.style, super.key});

  final int? gain;
  final int? invested;
  final TextStyle? style;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final style = this.style ?? context.styles.bodyMedium!;
    final (gain, invested) = (this.gain, this.invested);
    if (gain == null) {
      return Text(Texts.of(context).notKnown, style: style.copyWith(color: context.colors.muted));
    }
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    final share = invested == null || invested == 0 ? '' : ' (${returnText(gain / invested * 100)})';
    return Text(
      '${isHidden ? '₹••••' : formatSigned(gain)}$share',
      style: style.copyWith(color: gain < 0 ? context.colors.loss : context.colors.gain),
    );
  }
}

/// The one big number of a page, smaller when it would not fit.
class HeroAmount extends StatelessWidget {
  const HeroAmount(this.value, {this.color, super.key});

  final int value;
  final Color? color;

  @override
  Widget build(BuildContext context) => FittedBox(
    fit: BoxFit.scaleDown,
    child: Amount(
      value,
      format: AmountFormat.total,
      style: context.styles.headlineLarge!.copyWith(color: color),
    ),
  );
}

/// What is known, one line each, with thin lines between them.
class Facts extends StatelessWidget {
  const Facts(this.facts, {super.key});

  final List<(String, Widget)> facts;

  /// A fact that is only words.
  static Widget words(BuildContext context, String text) =>
      Text(text, textAlign: context.hasLargeText ? TextAlign.left : TextAlign.right, style: context.styles.titleSmall);

  static Widget amount(BuildContext context, int value) =>
      Amount(value, format: AmountFormat.total, style: context.styles.titleSmall);

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      for (final (index, (label, value)) in facts.indexed) ...[
        if (index > 0) const Divider(),
        DetailRow(label: label, value: value),
      ],
    ],
  );
}

/// What a whole is made of: each part with its share, the largest first.
class ShareSection extends StatelessWidget {
  const ShareSection({required this.title, required this.parts, super.key});

  final String title;
  final List<({String label, int value, int tint})> parts;

  @override
  Widget build(BuildContext context) {
    final sorted = [...parts]..sort((a, b) => b.value.compareTo(a.value));
    final total = parts.fold(0, (sum, part) => sum + part.value);
    return Section(
      title: title,
      children: [
        for (final part in sorted)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 6,
              children: [
                WithEnd(
                  end: Amount(part.value, format: AmountFormat.total, style: context.styles.titleSmall),
                  child: Text(part.label, style: context.styles.bodyMedium),
                ),
                ShareBar(share: total <= 0 ? 0 : part.value / total, tint: part.tint),
              ],
            ),
          ),
      ],
    );
  }
}

/// A share of a whole as a bar, and in percent.
class ShareBar extends StatelessWidget {
  const ShareBar({required this.share, required this.tint, super.key});

  final double share;
  final int tint;

  @override
  Widget build(BuildContext context) {
    final (background, foreground) = context.colors.tints[tint % 6];
    return Row(
      children: [
        Expanded(
          child: ExcludeSemantics(
            child: LinearProgressIndicator(
              value: share.clamp(0, 1),
              minHeight: 6,
              borderRadius: BorderRadius.circular(3),
              color: foreground,
              backgroundColor: background,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Text(share > 0 && share < 0.01 ? '<1%' : '${(share * 100).round()}%', style: context.styles.bodySmall),
      ],
    );
  }
}

/// One investment or loan in a list.
class WealthRow extends StatelessWidget {
  const WealthRow({
    required this.icon,
    required this.tint,
    required this.name,
    required this.about,
    required this.value,
    required this.onTap,
    this.note,
    super.key,
  });

  final IconData icon;
  final int tint;
  final String name;

  /// What is known about it, with commas between.
  final List<String> about;
  final int value;

  /// Below the amount, such as what was gained.
  final Widget? note;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        children: [
          IconTile(icon: icon, tint: tint),
          const SizedBox(width: 12),
          Expanded(
            child: WithEnd(
              end: Column(
                crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                children: [
                  Amount(value, format: AmountFormat.total, style: context.styles.titleSmall),
                  ?note,
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
                  Text(about.join(', '), style: context.styles.bodySmall),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// Something that comes, with its day and amount.
class DatedRow extends StatelessWidget {
  const DatedRow({required this.title, required this.about, this.amount, this.onTap, super.key});

  final String title;
  final String about;
  final int? amount;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        children: [
          Icon(LucideIcons.calendarClock, size: 18, color: context.colors.muted),
          const SizedBox(width: 12),
          Expanded(
            child: WithEnd(
              end: amount == null ? const SizedBox.shrink() : Amount(amount!, style: context.styles.titleSmall),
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
    ),
  );
}

/// A row that leads to another page.
class LinkPanel extends StatelessWidget {
  const LinkPanel({required this.icon, required this.label, required this.onTap, this.about, super.key});

  final IconData icon;
  final String label;

  /// The most important thing on that page, below its name.
  final Widget? about;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Panel(
    padding: EdgeInsets.zero,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(Sizes.side),
        child: Row(
          children: [
            Icon(icon, size: 18, color: context.colors.muted),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label, style: context.styles.titleSmall),
                  ?about,
                ],
              ),
            ),
            Icon(LucideIcons.chevronRight, size: 16, color: context.colors.muted),
          ],
        ),
      ),
    ),
  );
}

/// A field for a number, with what it is above it. Long words have room there, also in large text.
class NumberField extends StatelessWidget {
  const NumberField({
    required this.label,
    required this.text,
    required this.onChanged,
    this.hint,
    this.example,
    this.decimals = 2,
    this.isEnabled = true,
    this.sign,
    super.key,
  });

  final String label;
  final String text;
  final ValueChanged<String> onChanged;

  /// Said below it.
  final Widget? hint;

  /// Shown while it is empty.
  final String? example;
  final int decimals;
  final bool isEnabled;

  /// Such as ₹, in front of the number.
  final String? sign;

  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 6,
      children: [
        Text(label, style: context.styles.bodySmall),
        MoneyInput(
          text: text,
          decimals: decimals,
          isEnabled: isEnabled,
          decoration: InputDecoration(hintText: example, prefixText: sign),
          onChanged: onChanged,
        ),
        ?hint,
      ],
    ),
  );
}

/// A field for a name, with what it is above it.
class WordField extends StatelessWidget {
  const WordField({
    required this.label,
    required this.controller,
    this.hint,
    this.example,
    this.maxLength = 80,
    this.keyboard,
    this.isPrivate = false,
    this.lines = 1,
    super.key,
  });

  final String label;
  final TextEditingController controller;
  final String? hint;
  final String? example;
  final int maxLength;
  final TextInputType? keyboard;

  /// For numbers of cards and the like, which a keyboard must neither change nor learn.
  final bool isPrivate;

  /// How many lines there is room for at first. With more than one, it grows with what is typed.
  final int lines;

  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 6,
      children: [
        Text(label, style: context.styles.bodySmall),
        TextField(
          controller: controller,
          maxLength: maxLength,
          minLines: lines,
          maxLines: lines == 1 ? 1 : null,
          keyboardType: keyboard,
          autocorrect: !isPrivate,
          enableSuggestions: !isPrivate,
          enableIMEPersonalizedLearning: !isPrivate,
          textCapitalization: isPrivate ? TextCapitalization.none : TextCapitalization.sentences,
          decoration: InputDecoration(hintText: example, counterText: ''),
        ),
        if (hint != null) Text(hint!, style: context.styles.bodySmall),
      ],
    ),
  );
}

/// What the server answers to something that is typed. It is asked after a short pause, and the last answer stays until
/// the next one is there.
class LiveAnswer<Q extends Object, A extends Object> extends ConsumerStatefulWidget {
  const LiveAnswer({required this.question, required this.providerOf, required this.builder, super.key});

  final Q question;
  final FutureProvider<A> Function(Q question) providerOf;
  final Widget Function(BuildContext context, A answer) builder;

  @override
  ConsumerState<LiveAnswer<Q, A>> createState() => _LiveAnswerState<Q, A>();
}

class _LiveAnswerState<Q extends Object, A extends Object> extends ConsumerState<LiveAnswer<Q, A>> {
  static const _pause = Duration(milliseconds: 400);

  late Q _asked = widget.question;
  Timer? _timer;
  A? _shown;

  @override
  void didUpdateWidget(LiveAnswer<Q, A> old) {
    super.didUpdateWidget(old);
    if (old.question == widget.question) return;
    _timer?.cancel();
    _timer = Timer(_pause, () => setState(() => _asked = widget.question));
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final provider = widget.providerOf(_asked);
    final answer = ref.watch(provider);
    if (answer.hasError && !answer.isLoading) {
      return Problem(text: failureText(Texts.of(context), answer.error!), onRetry: () => ref.invalidate(provider));
    }
    final shown = answer.value ?? _shown;
    _shown = shown;
    return shown == null ? const Skeleton(height: 96) : widget.builder(context, shown);
  }
}

/// A month of a day, such as January 2027.
String monthText(Texts texts, String day) => Day(day).month(texts.localeName);

String dayText(Texts texts, String day) => Day(day).full(texts.localeName);

/// What came of it in a year, in percent. Green above zero, red below.
class YearlyReturn extends StatelessWidget {
  const YearlyReturn(this.percent, {super.key});

  /// Empty when it is not known.
  final num? percent;

  @override
  Widget build(BuildContext context) {
    final percent = this.percent;
    if (percent == null) return Facts.words(context, Texts.of(context).notKnown);
    return Text(
      returnText(percent),
      style: context.styles.titleSmall!.copyWith(color: percent < 0 ? context.colors.loss : context.colors.gain),
    );
  }
}
