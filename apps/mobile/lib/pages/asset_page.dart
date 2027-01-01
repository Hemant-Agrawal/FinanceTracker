import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/pages/asset_forms.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/upcoming.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/projection.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler/widgets/worth_chart.dart';
import 'package:richebutler_api/api.dart' show Asset, AssetValue;

/// A deposit, a flat or anything else with a value someone types in.
class AssetPage extends ConsumerWidget {
  const AssetPage(this.accountId, {required this.name, super.key});

  final String accountId;
  final String name;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final assets = ref.watch(assetsProvider);
    final item = assets.value?.where((item) => item.accountId == accountId).firstOrNull;
    return SectionPage(
      title: item?.name ?? name,
      action: item == null ? null : HistoryButton(id: accountId, name: item.name),
      error: assets.hasValue ? assets.error : null,
      onRefresh: () {
        ref
          ..invalidate(worthHistoryProvider)
          ..invalidate(assetValuesProvider(accountId));
        return ref.refresh(assetsProvider.future);
      },
      children: [
        if (item == null)
          if (assets.hasError && !assets.hasValue)
            Problem(text: failureText(texts, assets.error!), onRetry: () => ref.invalidate(assetsProvider))
          else if (!assets.hasValue)
            const Skeleton(height: 200)
          else
            const SizedBox.shrink()
        else ...[
          _Head(item),
          WorthChart(accountId: accountId, title: texts.valueOverTime),
          AssetValues(item),
          if (item.closedOn == null) ...[
            Upcoming(
              accountId: accountId,
              spaceId: item.spaceId,
              canAdd: item.canEdit,
              monthly: item.monthly,
              maturesOn: item.maturesOn == null ? null : Day(item.maturesOn!),
              maturityValue: item.maturityValue,
            ),
            Projection(value: item.value, rate: item.rate, monthly: item.monthly),
          ],
          BankDetails(accountId: accountId, name: item.name, isRow: true),
          LinkPanel(
            icon: LucideIcons.list,
            label: texts.transactions,
            onTap: () => openPage(context, AccountPage(accountId: accountId, name: item.name, isPlain: true)),
          ),
        ],
      ],
    );
  }
}

class _Head extends StatelessWidget {
  const _Head(this.item);

  final Asset item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = assetLook(texts, item.kind);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text([look.label, ?item.holder].join(', '), style: context.styles.bodyMedium),
          const SizedBox(height: 4),
          HeroAmount(item.value),
          if (item.gain != null && item.closedOn == null) Gain(gain: item.gain, invested: item.invested),
          const SizedBox(height: 8),
          Facts([
            if (item.invested case final invested?) (texts.putIn, Facts.amount(context, invested)),
            if (item.yearlyReturn case final rate?) (texts.yearlyXirr, YearlyReturn(rate)),
            if (item.rate case final rate?) (texts.interestYear, Facts.words(context, rateText(rate))),
            if (item.provider case final provider?) (texts.withWhom, Facts.words(context, provider)),
            if (item.maturesOn case final day?) (texts.maturesOn, Facts.words(context, dayText(texts, day))),
            if (item.maturityValue case final value?) (texts.paysOut, Facts.amount(context, value)),
            if (item.closedOn case final day?) (texts.closedOn, Facts.words(context, dayText(texts, day))),
            (texts.valueOf, Facts.words(context, dayText(texts, item.valueDate))),
          ]),
          AssetActions(item),
        ],
      ),
    );
  }
}

/// What can be done with an investment or loan. Nothing for someone who may only look.
class AssetActions extends ConsumerStatefulWidget {
  const AssetActions(this.item, {this.more, super.key});

  final Asset item;

  /// One more button while it is not closed.
  final Widget? more;

  @override
  ConsumerState<AssetActions> createState() => _AssetActionsState();
}

class _AssetActionsState extends ConsumerState<AssetActions> with Sending {
  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final isLoan = item.kind.isLoan;
    if (!item.canEdit) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 12,
      children: [
        if (item.moved != 0 && item.closedOn == null)
          AmountText(
            (show) => texts.includesMoved(show(item.moved), dayText(texts, item.valueDate)),
            style: context.styles.bodySmall,
          )
        else
          const SizedBox.shrink(),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: item.closedOn != null
              ? [
                  OutlinedButton(
                    onPressed: isBusy
                        ? null
                        : () => send(
                            () => ref.read(changesProvider).wealth((service) => service.reopenAsset(item.accountId)),
                          ),
                    child: Text(texts.undoClosing),
                  ),
                ]
              : [
                  FilledButton(
                    onPressed: () => openForm<void>(context, ValueForm(item)),
                    child: Text(isLoan ? texts.updateOwed : texts.updateValue),
                  ),
                  OutlinedButton(
                    onPressed: () => openForm<void>(context, AssetDetailsForm(item)),
                    child: Text(texts.change),
                  ),
                  OutlinedButton(
                    onPressed: () => openForm<void>(context, CloseAssetForm(item)),
                    child: Text(isLoan ? texts.markPaidOff : texts.markClosed),
                  ),
                  ?widget.more,
                ],
        ),
        FailureLine(failure),
      ],
    );
  }
}

/// Every value someone entered, the newest first. A wrong one can go.
class AssetValues extends ConsumerStatefulWidget {
  const AssetValues(this.item, {super.key});

  final Asset item;

  @override
  ConsumerState<AssetValues> createState() => _AssetValuesState();
}

class _AssetValuesState extends ConsumerState<AssetValues> with Sending {
  static const _few = 5;
  bool _showsAll = false;

  Future<void> _remove(Texts texts, AssetValue entry) async {
    if (!await confirm(context, title: texts.removeValue, action: texts.remove) || !mounted) return;
    await send(
      () => ref
          .read(changesProvider)
          .wealth((service) => service.removeAssetValue(widget.item.accountId, Day(entry.date))),
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = assetValuesProvider(widget.item.accountId);
    final values = ref.watch(provider);
    final rows = values.value;
    if (rows == null) {
      return values.hasError
          ? Problem(text: failureText(texts, values.error!), onRetry: () => ref.invalidate(provider))
          : const Skeleton(height: 96);
    }
    final canRemove = widget.item.canEdit && widget.item.closedOn == null && rows.length > 1;
    return Section(
      title: texts.enteredSoFar,
      action: rows.length <= _few
          ? null
          : TextButton(
              onPressed: () => setState(() => _showsAll = !_showsAll),
              child: Text(_showsAll ? texts.showLess : texts.showAll('${rows.length}')),
            ),
      children: [
        if (failure != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
            child: FailureLine(failure),
          ),
        for (final entry in rows.take(_showsAll ? rows.length : _few))
          Padding(
            padding: EdgeInsets.fromLTRB(Sizes.side, 8, canRemove ? 4 : Sizes.side, 8),
            child: Row(
              children: [
                Expanded(
                  child: WithEnd(
                    end: Column(
                      crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                      children: [
                        Amount(entry.value, style: context.styles.titleSmall),
                        if (entry.invested case final invested?)
                          AmountText((show) => texts.putInAmount(show(invested)), style: context.styles.bodySmall),
                      ],
                    ),
                    child: Text(dayText(texts, entry.date)),
                  ),
                ),
                if (canRemove)
                  IconButton(
                    tooltip: texts.remove,
                    icon: const Icon(LucideIcons.trash2, size: 18),
                    onPressed: isBusy ? null : () => _remove(texts, entry),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
