import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/accounts_page.dart';
import 'package:richebutler/pages/afford_page.dart';
import 'package:richebutler/pages/calendar_days.dart';
import 'package:richebutler/pages/pay_page.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/line_chart.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show CalendarMonth, ExpectedItem, Milestone;

/// What comes, what goes, and whether it is enough: from bills, SIPs, expected income and usual spending.
class CalendarPage extends ConsumerStatefulWidget {
  const CalendarPage({super.key});

  @override
  ConsumerState<CalendarPage> createState() => _CalendarPageState();
}

class _CalendarPageState extends ConsumerState<CalendarPage> {
  /// A day in the month or week that is shown.
  Day _day = Day.today();
  bool _isWeek = false;
  bool _countsEveryday = true;

  /// Stays while other days load, so the page does not jump.
  CalendarMonth? _shown;

  void _step(int count) => setState(() => _day = _isWeek ? _day.plus(7 * count) : _day.startOfMonth.plusMonths(count));

  /// The other view starts with the days that are on the screen.
  void _changeView(CalendarMonth data, {required bool isWeek}) => setState(() {
    _isWeek = isWeek;
    _day = data.holdsToday ? Day.today() : Day(data.days.first.date);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = calendarProvider((day: _day, isWeek: _isWeek, countsEveryday: _countsEveryday));
    final answer = ref.watch(provider);
    final data = answer.value ?? (answer.hasError ? null : _shown);
    _shown = data;
    if (data == null) {
      return SectionPage(
        title: texts.calendarTitle,
        onRefresh: () => ref.refresh(provider.future),
        children: [
          if (answer.hasError)
            Problem(text: failureText(texts, answer.error!), onRetry: () => ref.invalidate(provider))
          else ...const [Skeleton(height: 300), Skeleton(height: 260)],
        ],
      );
    }
    final milestones =
        ref.watch(milestonesProvider((Day(data.days.first.date), Day(data.days.last.date)))).value ??
        const <Milestone>[];
    final locale = texts.localeName;
    final title = _isWeek
        ? '${Day(data.days.first.date).short(locale)} – ${Day(data.days.last.date).full(locale)}'
        : Day(data.days.first.date).month(locale);
    return SectionPage(
      title: texts.calendarTitle,
      error: answer.error,
      onRefresh: () => ref.refresh(provider.future),
      children: [
        _Outlook(data, countsEveryday: _countsEveryday, onEveryday: (isOn) => setState(() => _countsEveryday = isOn)),
        if (data.lowest != null) const _Afford(),
        SegmentedButton(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(value: false, label: ShrinkingText(texts.monthView)),
            ButtonSegment(value: true, label: ShrinkingText(texts.weekView)),
          ],
          selected: {_isWeek},
          onSelectionChanged: (chosen) => _changeView(data, isWeek: chosen.first),
        ),
        Panel(
          padding: EdgeInsets.zero,
          child: Opacity(
            opacity: answer.isLoading && !answer.hasValue ? 0.6 : 1,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    IconButton(
                      tooltip: texts.earlier,
                      icon: const Icon(LucideIcons.chevronLeft, size: 20),
                      onPressed: () => _step(-1),
                    ),
                    Expanded(
                      child: Center(child: Heading(title, style: context.styles.titleMedium)),
                    ),
                    if (!data.holdsToday)
                      IconButton(
                        tooltip: texts.today,
                        icon: const Icon(LucideIcons.calendarCheck, size: 20),
                        onPressed: () => setState(() => _day = Day.today()),
                      ),
                    IconButton(
                      tooltip: texts.later,
                      icon: const Icon(LucideIcons.chevronRight, size: 20),
                      onPressed: () => _step(1),
                    ),
                  ],
                ),
                const Divider(),
                _Result(data),
                const Divider(),
                CalendarDays(data, milestones: milestones, isWeek: _isWeek, key: ValueKey((_isWeek, title))),
              ],
            ),
          ),
        ),
        if (milestones.isNotEmpty)
          Section(title: texts.milestones, children: [for (final item in milestones) MilestoneRow(item)]),
        if (data.items.isNotEmpty) _Upcoming(data.items),
      ],
    );
  }
}

extension on CalendarMonth {
  bool get holdsToday => days.any((day) => day.date == Day.today());
}

/// The answer first: is there enough?
class _Outlook extends StatelessWidget {
  const _Outlook(this.data, {required this.countsEveryday, required this.onEveryday});

  final CalendarMonth data;
  final bool countsEveryday;
  final ValueChanged<bool> onEveryday;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final CalendarMonth(:lowest, :short, :ahead) = data;
    if (lowest == null || ahead.isEmpty) {
      return Panel(
        child: Message(icon: LucideIcons.calendarClock, title: texts.seeComing, text: texts.seeComingText),
      );
    }
    final [first, last] = [Day(ahead.first.date), Day(ahead.last.date)];
    String shortDay(Day day) => day.short(texts.localeName);
    return Panel(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  texts.lowestAhead('${first.daysUntil(last)}'),
                  style: context.styles.bodyMedium!.copyWith(color: colors.muted),
                ),
                const SizedBox(height: 4),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Amount(
                    lowest.balance,
                    format: AmountFormat.total,
                    style: context.styles.headlineLarge!.copyWith(color: lowest.balance < 0 ? colors.loss : null),
                  ),
                ),
                Text(texts.onDay(Day(lowest.date).full(texts.localeName)), style: context.styles.bodySmall),
                const SizedBox(height: 12),
                if (short.isEmpty) _Said(icon: LucideIcons.circleCheck, color: colors.gain, child: Text(texts.enough)),
                for (final item in short)
                  InkWell(
                    onTap: () => openPage(context, AccountPage(accountId: item.accountId, name: item.name)),
                    child: _Said(
                      icon: LucideIcons.triangleAlert,
                      color: colors.due,
                      child: AmountText(
                        (show) => item.because == null
                            ? texts.shortOn(item.name, show(item.by), shortDay(Day(item.date)))
                            : texts.shortBecause(item.name, show(item.by), shortDay(Day(item.date)), item.because!),
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                LineChart(
                  title: texts.expectedUntil(last.full(texts.localeName)),
                  points: [for (final point in ahead) (label: shortDay(Day(point.date)), value: point.balance)],
                  caption: Text(texts.estimate(shortDay(first), shortDay(last)), style: context.styles.bodySmall),
                ),
              ],
            ),
          ),
          const Divider(),
          SwitchListTile(
            title: Text(texts.countEveryday, style: context.styles.titleSmall),
            subtitle: data.everyday > 0
                ? AmountText((show) => texts.everydayText(show(data.everyday)), style: context.styles.bodySmall)
                : Text(texts.everydayNone, style: context.styles.bodySmall),
            value: countsEveryday,
            onChanged: onEveryday,
          ),
        ],
      ),
    );
  }
}

class _Said extends StatelessWidget {
  const _Said({required this.icon, required this.color, required this.child});

  final IconData icon;
  final Color color;
  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 8,
      children: [
        Icon(icon, size: 18, color: color),
        Expanded(child: child),
      ],
    ),
  );
}

class _Afford extends StatelessWidget {
  const _Afford();

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Panel(
      padding: EdgeInsets.zero,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 4),
        leading: const IconTile(icon: LucideIcons.shoppingBag, tint: 3),
        title: Text(texts.afford, style: context.styles.titleSmall),
        subtitle: Text(texts.affordText, style: context.styles.bodySmall),
        trailing: Icon(LucideIcons.chevronRight, size: 18, color: context.colors.muted),
        onTap: () => openForm<void>(context, const AffordPage()),
      ),
    );
  }
}

/// What came, what went, and what is left of it. In a time that still runs, also what is planned.
class _Result extends StatelessWidget {
  const _Result(this.data);

  final CalendarMonth data;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final received = data.days.fold(0, (sum, day) => sum + day.received);
    final spent = data.days.fold(0, (sum, day) => sum + day.spent);
    final planned = data.items.where((item) => item.isCounted).fold(0, (sum, item) => sum + item.amount);
    final net = received - spent;
    final isAhead = Day.today().daysUntil(Day(data.days.last.date)) >= 0;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
      child: Wrap(
        spacing: 24,
        runSpacing: 12,
        children: [
          for (final (label, value, format, color) in [
            (texts.cameIn, received, AmountFormat.plain, null),
            // With more refunds than spending, money came back.
            (spent < 0 ? texts.cameBack : texts.wentOut, spent.abs(), AmountFormat.plain, null),
            (
              texts.netResult,
              net,
              AmountFormat.signed,
              net < 0
                  ? colors.loss
                  : net > 0
                  ? colors.gain
                  : null,
            ),
            if (isAhead) (texts.stillPlanned, planned, AmountFormat.signed, null),
          ])
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: context.styles.bodySmall),
                Amount(
                  value,
                  format: format,
                  style: context.styles.titleMedium!.copyWith(color: color),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

/// Bills, SIPs and income that are still to come in the time that is shown.
class _Upcoming extends StatelessWidget {
  const _Upcoming(this.items);

  final List<ExpectedItem> items;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final out = items.where((item) => item.isCounted && item.amount < 0).fold(0, (sum, item) => sum - item.amount);
    return Section(
      title: texts.comingUp,
      children: [
        if (out > 0)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
            child: AmountText((show) => texts.toPay(show(out)), style: context.styles.bodyMedium),
          ),
        for (final item in items) ExpectedRow(item, showsDay: true, onPay: (billId) => payBillOf(context, billId)),
      ],
    );
  }
}
