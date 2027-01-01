import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show HandoverContent, HandoverItem;

/// All that someone wrote down for their family, on one page.
class HandoverReader extends StatelessWidget {
  const HandoverReader(this.content, {this.note, super.key});

  final HandoverContent content;

  /// Said above when it is only a preview.
  final String? note;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final things = content.items.where((item) => (item.amount ?? 0) >= 0);
    final debts = content.items.where((item) => (item.amount ?? 0) < 0);
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    Widget padded(Widget child) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: child,
    );
    final sections = [
      if (note != null) Text(note!, style: muted),
      if (content.letter.isNotEmpty)
        Section(
          title: texts.readFirst,
          children: [padded(SelectableText(content.letter, style: context.styles.bodyMedium))],
        ),
      if (things.isNotEmpty)
        Section(title: texts.whatThereIs, children: [for (final item in things) padded(_Thing(item))]),
      if (debts.isNotEmpty)
        Section(title: texts.whatIsOwed, children: [for (final item in debts) padded(_Thing(item))]),
      if (content.payments.isNotEmpty)
        Section(
          title: texts.goesOnByItself,
          children: [
            for (final payment in content.payments)
              padded(
                WithEnd(
                  end: payment.amount == null
                      ? const SizedBox.shrink()
                      : Amount(payment.amount!, style: context.styles.titleSmall),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(payment.name, style: context.styles.titleSmall),
                      Text(
                        texts.paymentAbout(
                          billLook(texts, payment.kind).label,
                          payment.account,
                          dayText(texts, payment.nextDue),
                        ),
                        style: context.styles.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      if (content.cards.isNotEmpty)
        Section(
          title: texts.cardsToCancel,
          children: [
            for (final card in content.cards)
              padded(
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(card.label, style: context.styles.titleSmall),
                    Text(
                      [?card.network, if (card.ending case final ending?) '•••• $ending'].join(' '),
                      style: context.styles.bodySmall,
                    ),
                  ],
                ),
              ),
          ],
        ),
    ];
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.handoverOf(content.ownerName))),
      body: SafeArea(
        top: false,
        child: ListView.separated(
          padding: const EdgeInsets.all(Sizes.side),
          itemCount: sections.length,
          separatorBuilder: (_, _) => const SizedBox(height: Sizes.gap),
          itemBuilder: (_, index) => sections[index],
        ),
      ),
    );
  }
}

class _Thing extends StatelessWidget {
  const _Thing(this.item);

  final HandoverItem item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final HandoverItem(:amount, :bank, :fields) = item;
    final facts = [
      (texts.provBank, item.provider),
      (texts.holder, item.holder),
      (texts.familySpace, item.spaceName),
      (texts.nominee, item.nominee ?? (item.needsNominee ? texts.noneWritten : null)),
      (texts.accountNumber, bank?.accountNumber),
      ('IFSC', bank?.ifsc),
      (texts.branch, bank?.branch),
      (texts.customerId, bank?.customerId),
      (texts.phoneAtBank, bank?.phone),
      (texts.maturesOn, item.maturesOn == null ? null : dayText(texts, item.maturesOn!)),
      (texts.papers, fields.papers),
      (texts.whomToCall, fields.contact),
      (texts.note, fields.note),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        WithEnd(
          end: amount == null
              ? const SizedBox.shrink()
              : Amount(amount, format: AmountFormat.total, style: context.styles.titleSmall),
          child: Text(item.name, style: context.styles.titleSmall),
        ),
        for (final (label, value) in facts)
          if (value != null && value.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              // Whoever reads it may need to copy a number or call someone.
              child: SelectableText.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: '$label: ',
                      style: TextStyle(color: context.colors.muted),
                    ),
                    TextSpan(text: value),
                  ],
                ),
                style: context.styles.bodyMedium,
              ),
            ),
        for (final part in item.parts)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: WithEnd(
              end: part.amount == null
                  ? const SizedBox.shrink()
                  : Amount(part.amount!, style: context.styles.bodySmall),
              child: Text(part.name, style: context.styles.bodySmall),
            ),
          ),
      ],
    );
  }
}
