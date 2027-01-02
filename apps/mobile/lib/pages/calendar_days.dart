import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/pay_page.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/milestone_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show CalendarDay, CalendarMonth, ExpectedItem, Milestone;

/// With more refunds than spending on a day, money came back.
String _spentText(Texts texts, int spent, String Function(int value) show) =>
    spent < 0 ? texts.cameBackAmount(show(-spent)) : texts.spentAmount(show(spent));

/// The days on which something happens.
class CalendarDays extends StatefulWidget {
  const CalendarDays(this.data, {required this.milestones, required this.isWeek, super.key});

  final CalendarMonth data;
  final List<Milestone> milestones;
  final bool isWeek;

  @override
  State<CalendarDays> createState() => _CalendarDaysState();
}

class _CalendarDaysState extends State<CalendarDays> {
  bool _showsPast = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final CalendarDays(:data, :milestones, :isWeek) = widget;
    final today = Day.today();
    final active = [
      for (final day in data.days)
        if (day.spent != 0 ||
            day.received != 0 ||
            day.date == today ||
            data.items.any((item) => item.date == day.date) ||
            milestones.any((item) => item.date == day.date))
          day,
    ];
    // In the running month, what is still to come is the question. The rest is one tap away.
    final isRunning = data.days.any((day) => day.date == today);
    final days = isRunning && !isWeek && !_showsPast
        ? active.where((day) => today.daysUntil(Day(day.date)) >= 0).toList()
        : active;
    if (days.isEmpty) {
      return Padding(
        padding: const EdgeInsets.all(Sizes.side),
        child: Text(isWeek ? texts.nothingWeek : texts.nothingMonth, style: context.styles.bodyMedium),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (days.length < active.length) ...[
          TextButton(onPressed: () => setState(() => _showsPast = true), child: Text(texts.showEarlier)),
          const Divider(),
        ],
        for (final (index, day) in days.indexed) ...[
          if (index > 0) const Divider(),
          _DayRow(
            day,
            items: data.items.where((item) => item.date == day.date).toList(),
            milestones: milestones.where((item) => item.date == day.date).toList(),
          ),
        ],
      ],
    );
  }
}

class _DayRow extends StatelessWidget {
  const _DayRow(this.day, {required this.items, required this.milestones});

  final CalendarDay day;
  final List<ExpectedItem> items;
  final List<Milestone> milestones;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final small = context.styles.bodySmall!;
    final date = Day(day.date);
    final isToday = date == Day.today();
    final onColor = isToday ? colors.onAccent : null;
    return InkWell(
      onTap: () => openSheet(context, _DaySheet(day, items: items, milestones: milestones)),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              label: date.full(texts.localeName),
              excludeSemantics: true,
              child: Container(
                width: 40,
                height: 40,
                padding: const EdgeInsets.all(2),
                decoration: BoxDecoration(
                  color: isToday ? colors.accent : colors.hover,
                  borderRadius: BorderRadius.circular(Sizes.control),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Column(
                    children: [
                      Text(
                        '${date.forCalendar.day}',
                        style: context.styles.titleMedium!.copyWith(color: onColor, height: 1.1),
                      ),
                      Text(
                        date.weekday(texts.localeName),
                        style: small.copyWith(color: onColor, fontSize: 11, height: 1.1),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 2,
                children: [
                  for (final item in milestones)
                    Row(
                      spacing: 6,
                      children: [
                        Icon(milestoneLook(item.kind).icon, size: 14, color: colors.accent),
                        Expanded(
                          child: AmountText(
                            (show) => milestoneText(texts, item, show),
                            style: context.styles.labelLarge!.copyWith(color: colors.accent),
                          ),
                        ),
                      ],
                    ),
                  for (final item in items)
                    WithEnd(
                      end: Amount(item.amount, format: AmountFormat.signed),
                      child: Text(item.name, style: context.styles.titleSmall),
                    ),
                  if (day.spent != 0 || day.received != 0)
                    AmountText(
                      (show) => [
                        if (day.spent != 0) _spentText(texts, day.spent, show),
                        if (day.received != 0) texts.receivedAmount(show(day.received)),
                      ].join(', '),
                      style: small,
                    ),
                  if (day.balance case final balance?)
                    AmountText(
                      (show) => texts.leftThatEvening(show(balance)),
                      style: small.copyWith(color: balance < 0 ? colors.loss : null),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Everything about one day.
class _DaySheet extends ConsumerWidget {
  const _DaySheet(this.day, {required this.items, required this.milestones});

  final CalendarDay day;
  final List<ExpectedItem> items;
  final List<Milestone> milestones;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final date = Day(day.date);
    final isPast = date.daysUntil(Day.today()) >= 0;
    final hasMoved = day.spent != 0 || day.received != 0;
    return SafeArea(
      child: Cascade(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.only(bottom: 16),
          children: arriving([
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
              child: Heading(date.full(texts.localeName), style: context.styles.titleMedium),
            ),
            for (final item in milestones) MilestoneRow(item),
            if (day.balance case final balance?)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      texts.expectedEvening,
                      style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
                    ),
                    Amount(
                      balance,
                      format: AmountFormat.total,
                      style: context.styles.titleLarge!.copyWith(color: balance < 0 ? context.colors.loss : null),
                    ),
                  ],
                ),
              ),
            for (final item in items)
              ExpectedRow(
                item,
                onPay: (billId) {
                  final page = Navigator.of(context)..pop();
                  payBillOf(page.context, billId);
                },
              ),
            if (isPast && hasMoved)
              TextButton(
                onPressed: () {
                  ref
                      .read(homeTabProvider.notifier)
                      .openTransactions(TransactionFilter(period: (from: date, to: date)));
                  Navigator.of(context).popUntil((route) => route.isFirst);
                },
                child: Text(texts.seeSpent),
              ),
            if (items.isEmpty && milestones.isEmpty && !hasMoved)
              Padding(
                padding: const EdgeInsets.all(Sizes.side),
                child: Text(texts.nothingAtAll, style: context.styles.bodyMedium),
              ),
          ]),
        ),
      ),
    );
  }
}

/// A payment or income that is still to come.
class ExpectedRow extends StatelessWidget {
  const ExpectedRow(this.item, {required this.onPay, this.showsDay = false, super.key});

  final ExpectedItem item;
  final bool showsDay;
  final ValueChanged<String> onPay;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final date = Day(item.date);
    final small = context.styles.bodySmall!;
    final about = [
      if (showsDay) date.short(texts.localeName),
      if (!item.isCounted) texts.maturesNote else ?item.account,
    ].join(', ');
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
      child: WithEnd(
        end: Column(
          crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
          children: [
            Amount(
              item.amount,
              format: AmountFormat.signed,
              style: context.styles.titleSmall!.copyWith(color: item.amount > 0 ? context.colors.gain : null),
            ),
            if (item.billId case final billId? when date.daysUntil(Day.today()) >= 0)
              TextButton(
                onPressed: () => onPay(billId),
                child: Text(
                  item.amount > 0 ? texts.receivedAction : texts.paidAction,
                  semanticsLabel: texts.markAs(item.name, item.amount > 0 ? texts.receivedWord : texts.paidWord),
                ),
              ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(item.name, style: context.styles.titleSmall),
            if (item.isLate) Text(texts.lateDot, style: small.copyWith(color: context.colors.loss)),
            if (about.isNotEmpty) Text(about, style: small),
          ],
        ),
      ),
    );
  }
}

class MilestoneRow extends StatelessWidget {
  const MilestoneRow(this.item, {super.key});

  final Milestone item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = milestoneLook(item.kind);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
      child: Row(
        spacing: 12,
        children: [
          IconTile(icon: look.icon, tint: look.tint),
          Expanded(
            child: WithEnd(
              end: Text(Day(item.date).short(texts.localeName), style: context.styles.bodySmall),
              child: AmountText((show) => milestoneText(texts, item, show), style: context.styles.titleSmall),
            ),
          ),
        ],
      ),
    );
  }
}
