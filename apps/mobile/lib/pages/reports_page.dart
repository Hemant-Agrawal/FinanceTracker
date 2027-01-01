import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/providers/insights_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show EntryTypeFilter, ReportMonth, ReportPeriod, SpendingReport;

/// The first day of the month or year a day is in.
Day _startOf(ReportPeriod period, Day day) {
  if (period == ReportPeriod.month) return day.startOfMonth;
  final year = int.parse(day.value.substring(0, 4));
  if (period == ReportPeriod.year) return Day('$year-01-01');
  return Day('${int.parse(day.value.substring(5, 7)) < 4 ? year - 1 : year}-04-01');
}

/// What a period is called. A financial year has two years in its name.
String _nameOf(Texts texts, ReportPeriod period, Day from) {
  if (period == ReportPeriod.month) return from.month(texts.localeName);
  final year = int.parse(from.value.substring(0, 4));
  return period == ReportPeriod.year ? '$year' : texts.fyName('$year', '${year + 1}');
}

/// Where the money went and where it came from, by month or year.
class ReportsPage extends ConsumerStatefulWidget {
  const ReportsPage({super.key});

  @override
  ConsumerState<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends ConsumerState<ReportsPage> {
  ReportPeriod _period = ReportPeriod.month;
  late Day _from = _startOf(_period, Day.today());
  String? _spaceId;

  /// Stays while the next one is on its way, so the page does not jump.
  SpendingReport? _shown;

  void _show(ReportPeriod period, Day from) => setState(() {
    _period = period;
    _from = from;
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = reportProvider((period: _period, day: _from, spaceId: _spaceId));
    final report = ref.watch(provider);
    final isLatest = _from == _startOf(_period, Day.today());
    final isFailed = report.hasError && !report.isLoading;
    final data = report.value ?? (isFailed ? null : _shown);
    _shown = data;

    void step(int direction) => _show(_period, _from.plusMonths(direction * (_period == ReportPeriod.month ? 1 : 12)));
    return SectionPage(
      title: texts.reports,
      error: report.hasValue ? report.error : null,
      onRefresh: () => ref.refresh(provider.future),
      children: [
        if (ref.watch(signedInProvider).me.spaces.length > 1)
          SpacePills(chosen: _spaceId, onChosen: (id) => setState(() => _spaceId = id)),
        ChoicePills(
          options: [
            (ReportPeriod.month, texts.month),
            (ReportPeriod.fy, texts.financialYearWord),
            (ReportPeriod.year, texts.calendarYearWord),
          ],
          chosen: _period,
          // From a year back to a month, the month of today is more useful than the first one.
          onChosen: (next) => _show(next, _startOf(next, isLatest ? Day.today() : _from)),
        ),
        Panel(
          padding: const EdgeInsets.fromLTRB(4, 4, 4, Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  IconButton(
                    tooltip: texts.earlier,
                    onPressed: () => step(-1),
                    icon: const Icon(LucideIcons.chevronLeft, size: 18),
                  ),
                  Expanded(
                    child: Text(
                      _nameOf(texts, _period, _from),
                      textAlign: TextAlign.center,
                      style: context.styles.titleSmall,
                    ),
                  ),
                  IconButton(
                    tooltip: texts.later,
                    onPressed: isLatest ? null : () => step(1),
                    icon: const Icon(LucideIcons.chevronRight, size: 18),
                  ),
                ],
              ),
              if (data != null) Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: _Overall(data)),
            ],
          ),
        ),
        if (isFailed && data == null)
          Problem(text: failureText(texts, report.error!), onRetry: () => ref.invalidate(provider))
        else if (data == null)
          const Skeleton(height: 280)
        else ...[
          if (data.spent == 0 && data.received == 0)
            Panel(
              child: Message(
                icon: LucideIcons.chartPie,
                title: texts.nothingInReport,
                text: texts.nothingInReportText,
                action: isLatest
                    ? OutlinedButton(
                        onPressed: () => openForm<void>(context, const EntryPage()),
                        child: Text(texts.addExpense),
                      )
                    : null,
              ),
            ),
          _Spending(data, spaceId: _spaceId),
          _Months(
            data.months,
            current: _period == ReportPeriod.month ? _from.value.substring(0, 7) : null,
            onOpen: (month) => _show(ReportPeriod.month, Day('$month-01')),
          ),
          _Income(data, spaceId: _spaceId),
          _Payees(data, spaceId: _spaceId),
        ],
      ],
    );
  }
}

class _Overall extends StatelessWidget {
  const _Overall(this.data);

  final SpendingReport data;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    Widget figure(String label, int value) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.styles.bodySmall),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Amount(value, format: AmountFormat.total, style: context.styles.titleMedium),
        ),
      ],
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(texts.spent, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
        const SizedBox(height: 4),
        HeroAmount(data.spent),
        const SizedBox(height: 4),
        _Comparison(data),
        const SizedBox(height: 12),
        Wrap(
          spacing: 32,
          runSpacing: 8,
          children: [
            figure(texts.typeReceived, data.received),
            figure(data.received < data.spent ? texts.shortMoney : texts.keptMoney, data.received - data.spent),
          ],
        ),
      ],
    );
  }
}

class _Comparison extends StatelessWidget {
  const _Comparison(this.data);

  final SpendingReport data;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final before = data.before;
    if (before.spent == 0) return Text(texts.nothingToCompare, style: context.styles.bodySmall);
    final (from, to) = (Day(before.from), Day(before.to));
    // Only a month is close enough to go without the year.
    final isMonth = from.startOfMonth == to.startOfMonth;
    String show(Day day) => isMonth ? day.short(texts.localeName) : day.full(texts.localeName);
    final when = texts.fromTo(show(from), show(to));
    final difference = data.spent - before.spent;
    return AmountText(
      (show) => difference == 0
          ? texts.sameAsTime(when)
          : texts.differsFrom(show(difference.abs()), difference > 0 ? texts.moreWord : texts.lessWord, when),
      style: context.styles.bodySmall,
    );
  }
}

/// A number, and the transactions behind it after a tap.
class _Row extends ConsumerWidget {
  const _Row({
    required this.data,
    required this.spaceId,
    required this.type,
    required this.name,
    required this.value,
    required this.detail,
    this.category,
    this.search = '',
    this.share,
  });

  final SpendingReport data;
  final String? spaceId;
  final EntryTypeFilter type;
  final String name;
  final int value;
  final Widget detail;

  /// The category it is about, or what to search for.
  final String? category;
  final String search;

  /// Part of the whole, 0 to 1.
  final double? share;

  @override
  Widget build(BuildContext context, WidgetRef ref) => InkWell(
    onTap: () {
      ref
          .read(homeTabProvider.notifier)
          .openTransactions(
            TransactionFilter(
              search: search,
              spaceId: spaceId,
              type: type,
              period: (from: Day(data.from), to: Day(data.to)),
              categories: {?category},
            ),
          );
      Navigator.of(context).popUntil((route) => route.isFirst);
    },
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        children: [
          if (category case final category?) ...[
            CategoryIcon(name: category, spaceId: spaceId),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 4,
              children: [
                WithEnd(
                  end: Amount(value, style: context.styles.titleSmall),
                  child: Text(name, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
                ),
                if (share case final share?)
                  ExcludeSemantics(
                    child: LinearProgressIndicator(
                      value: share.clamp(0.01, 1),
                      minHeight: 6,
                      borderRadius: BorderRadius.circular(3),
                      color: context.colors.accent,
                      backgroundColor: context.colors.hover,
                    ),
                  ),
                detail,
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

String _percent(Texts texts, double share) => share < 0.01 ? texts.underOne : '${(share * 100).round()}%';

class _Spending extends StatelessWidget {
  const _Spending(this.data, {required this.spaceId});

  final SpendingReport data;
  final String? spaceId;

  @override
  Widget build(BuildContext context) {
    if (data.spending.isEmpty) return const SizedBox.shrink();
    final texts = Texts.of(context);
    return Section(
      title: texts.whereItWent,
      children: [
        for (final item in data.spending)
          _Row(
            data: data,
            spaceId: spaceId,
            type: EntryTypeFilter.expense,
            category: item.name,
            name: categoryTitle(texts, item.name),
            value: item.amount,
            share: item.amount / data.spent,
            detail: AmountText((show) {
              final difference = item.amount - item.before;
              final word = difference > 0 ? texts.moreWord : texts.lessWord;
              return texts.ofSpent(_percent(texts, item.amount / data.spent)) +
                  (item.before > 0 && difference != 0 ? texts.thanBefore(show(difference.abs()), word) : '');
            }, style: context.styles.bodySmall),
          ),
      ],
    );
  }
}

class _Income extends StatelessWidget {
  const _Income(this.data, {required this.spaceId});

  final SpendingReport data;
  final String? spaceId;

  @override
  Widget build(BuildContext context) {
    if (data.income.isEmpty) return const SizedBox.shrink();
    final texts = Texts.of(context);
    return Section(
      title: texts.whereItCameFrom,
      children: [
        for (final item in data.income)
          _Row(
            data: data,
            spaceId: spaceId,
            type: EntryTypeFilter.income,
            category: item.name,
            name: categoryTitle(texts, item.name),
            value: item.amount,
            detail: Text(
              texts.ofReceived(_percent(texts, item.amount / data.received)),
              style: context.styles.bodySmall,
            ),
          ),
      ],
    );
  }
}

class _Payees extends StatelessWidget {
  const _Payees(this.data, {required this.spaceId});

  final SpendingReport data;
  final String? spaceId;

  @override
  Widget build(BuildContext context) {
    if (data.payees.isEmpty) return const SizedBox.shrink();
    final texts = Texts.of(context);
    return Section(
      title: texts.mostSpentOn,
      children: [
        for (final item in data.payees)
          _Row(
            data: data,
            spaceId: spaceId,
            type: EntryTypeFilter.expense,
            search: item.name,
            name: item.name,
            value: item.amount,
            detail: Text(
              item.count == 1 ? texts.onceWord : texts.timesCount('${item.count}'),
              style: context.styles.bodySmall,
            ),
          ),
      ],
    );
  }
}

/// Two bars a month on one scale. Tapping a month opens its report.
class _Months extends StatelessWidget {
  const _Months(this.months, {required this.current, required this.onOpen});

  static const _height = 144.0;

  final List<ReportMonth> months;

  /// The month the page is about.
  final String? current;
  final ValueChanged<String> onOpen;

  @override
  Widget build(BuildContext context) {
    final highest = months.fold(0, (most, month) => max(most, max(month.spent, month.received)));
    if (highest == 0) return const SizedBox.shrink();
    final texts = Texts.of(context);
    final colors = context.colors;
    final thisMonth = Day.today().value.substring(0, 7);
    Widget legend(Color color, String label) => Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
        ),
        Flexible(child: Text(label, style: context.styles.bodySmall)),
      ],
    );
    Widget bar(int value, Color color) => Flexible(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 24),
        height: value == 0 ? 0 : max(2, value / highest * _height),
        decoration: BoxDecoration(
          color: color,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
        ),
      ),
    );
    Widget column(ReportMonth month) {
      final day = Day('${month.month}-01');
      // Twelve names do not fit on a narrow phone, their first letters do.
      final name = DateFormat.MMM(texts.localeName).format(day.forCalendar);
      return Expanded(
        child: InkWell(
          borderRadius: BorderRadius.circular(Sizes.control),
          onTap: month.month.compareTo(thisMonth) > 0 ? null : () => onOpen(month.month),
          child: Semantics(
            button: true,
            child: Column(
              spacing: 6,
              children: [
                SizedBox(
                  height: _height,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    mainAxisAlignment: MainAxisAlignment.center,
                    spacing: 2,
                    children: [bar(month.spent, colors.accent), bar(month.received, colors.fieldLine)],
                  ),
                ),
                // Read out instead of the bars.
                Stack(
                  alignment: Alignment.center,
                  children: [
                    ExcludeSemantics(
                      child: ShrinkingText(
                        months.length > 6 ? name.characters.first : name,
                        style: month.month == current
                            ? context.styles.bodySmall!.copyWith(color: colors.ink, fontWeight: FontWeight.w600)
                            : context.styles.bodySmall,
                      ),
                    ),
                    SizedBox(
                      width: 1,
                      height: 1,
                      child: Opacity(
                        opacity: 0,
                        alwaysIncludeSemantics: true,
                        child: AmountText(
                          (show) =>
                              '${day.month(texts.localeName)}: ${texts.spent} ${show(month.spent)}, '
                              '${texts.typeReceived} ${show(month.received)}',
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
              ],
            ),
          ),
        ),
      );
    }

    return Section(
      title: texts.monthByMonth,
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              Wrap(
                spacing: 16,
                runSpacing: 4,
                children: [legend(colors.accent, texts.spent), legend(colors.fieldLine, texts.typeReceived)],
              ),
              Row(spacing: 2, children: [for (final month in months) column(month)]),
            ],
          ),
        ),
      ],
    );
  }
}
