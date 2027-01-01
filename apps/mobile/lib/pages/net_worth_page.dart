import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/worth_chart.dart';
import 'package:richebutler_api/api.dart' show NetWorth, NetWorthGroup, NetWorthItem, NetWorthKey;

AccountLook _lookOf(Texts texts, NetWorthKey key) => switch (key) {
  NetWorthKey.cash => (label: texts.worthCash, icon: LucideIcons.banknote, tint: 0),
  NetWorthKey.funds => (label: texts.kindFunds, icon: LucideIcons.trendingUp, tint: 1),
  NetWorthKey.stocks => (label: texts.worthStocks, icon: LucideIcons.chartCandlestick, tint: 3),
  NetWorthKey.fixed => (label: texts.worthFixed, icon: LucideIcons.piggyBank, tint: 2),
  NetWorthKey.retirement => (label: texts.worthRetirement, icon: LucideIcons.umbrella, tint: 5),
  NetWorthKey.property => (label: texts.worthProperty, icon: LucideIcons.building2, tint: 2),
  NetWorthKey.gold => (label: texts.worthGold, icon: LucideIcons.gem, tint: 4),
  NetWorthKey.vehicles => (label: texts.worthVehicles, icon: LucideIcons.car, tint: 5),
  NetWorthKey.lent => (label: texts.worthLent, icon: LucideIcons.handCoins, tint: 1),
  NetWorthKey.loans => (label: texts.worthLoans, icon: LucideIcons.landmark, tint: 4),
  NetWorthKey.cards => (label: texts.worthCards, icon: LucideIcons.creditCard, tint: 4),
  NetWorthKey.friends => (label: texts.worthFriends, icon: LucideIcons.split, tint: 5),
  NetWorthKey.overdrawn => (label: texts.worthOverdrawn, icon: LucideIcons.triangleAlert, tint: 2),
  _ => (label: texts.worthOther, icon: LucideIcons.shapes, tint: 3),
};

/// Everything someone owns, less what they owe.
class NetWorthPage extends ConsumerStatefulWidget {
  const NetWorthPage({super.key});

  @override
  ConsumerState<NetWorthPage> createState() => _NetWorthPageState();
}

class _NetWorthPageState extends ConsumerState<NetWorthPage> {
  String? _spaceId;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final worth = ref.watch(netWorthProvider(_spaceId));
    return SectionPage(
      title: texts.netWorth,
      error: worth.hasValue ? worth.error : null,
      onRefresh: () {
        ref.invalidate(worthHistoryProvider);
        return ref.refresh(netWorthProvider(_spaceId).future);
      },
      children: [
        if (ref.watch(signedInProvider).me.spaces.length > 1)
          SpacePills(chosen: _spaceId, onChosen: (id) => setState(() => _spaceId = id)),
        ...switch (worth) {
          AsyncValue(:final value?) when value.owned.isEmpty && value.owed.isEmpty => [
            Panel(
              child: StartWithAccount(icon: LucideIcons.scale, title: texts.worthEmpty),
            ),
          ],
          AsyncValue(:final value?) => [
            _Overall(value),
            WorthChart(spaceId: _spaceId),
            if (value.owned.isNotEmpty) _Side(texts.whatYouOwn, value.owned, value.totalOwned),
            if (value.owed.isNotEmpty) _Side(texts.whatYouOwe, value.owed, value.totalOwed),
          ],
          AsyncError(:final error) => [
            Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(netWorthProvider(_spaceId))),
          ],
          _ => const [Skeleton(height: 160), Skeleton(height: 240)],
        },
      ],
    );
  }
}

class _Overall extends StatelessWidget {
  const _Overall(this.worth);

  final NetWorth worth;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    Widget part(String label, int value, Color? color) => Container(
      constraints: const BoxConstraints(minWidth: 140),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: colors.hover, borderRadius: BorderRadius.circular(Sizes.control)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: context.styles.bodySmall),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Amount(value, style: context.styles.titleMedium!.copyWith(color: color)),
          ),
        ],
      ),
    );
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.netWorth, style: context.styles.bodyMedium!.copyWith(color: colors.muted)),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Amount(worth.net, format: AmountFormat.total, style: context.styles.headlineLarge),
          ),
          const SizedBox(height: Sizes.side),
          Wrap(
            spacing: Sizes.gap,
            runSpacing: Sizes.gap,
            children: [
              part(texts.youOwn, worth.totalOwned, colors.gain),
              part(texts.youOwe, worth.totalOwed, worth.totalOwed > 0 ? colors.loss : null),
            ],
          ),
        ],
      ),
    );
  }
}

class _Side extends StatelessWidget {
  const _Side(this.title, this.groups, this.total);

  final String title;
  final List<NetWorthGroup> groups;
  final int total;

  @override
  Widget build(BuildContext context) => Section(
    title: title,
    children: [for (final group in groups) _Group(group, key: ValueKey(group.key), total: total)],
  );
}

/// One kind with its share of the whole. A tap shows what is in it.
class _Group extends StatefulWidget {
  const _Group(this.group, {required this.total, super.key});

  final NetWorthGroup group;
  final int total;

  @override
  State<_Group> createState() => _GroupState();
}

class _GroupState extends State<_Group> {
  bool _isOpen = false;

  @override
  Widget build(BuildContext context) {
    final look = _lookOf(Texts.of(context), widget.group.key);
    final share = widget.total == 0 ? 0.0 : widget.group.total / widget.total;
    final (background, foreground) = context.colors.tints[look.tint];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          button: true,
          expanded: _isOpen,
          child: InkWell(
            onTap: () => setState(() => _isOpen = !_isOpen),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
              child: Row(
                children: [
                  IconTile(icon: look.icon, tint: look.tint),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 6,
                      children: [
                        WithEnd(
                          end: Amount(widget.group.total, style: context.styles.titleSmall),
                          child: Text(look.label, style: context.styles.titleSmall),
                        ),
                        Row(
                          children: [
                            Expanded(
                              child: ExcludeSemantics(
                                child: LinearProgressIndicator(
                                  value: share,
                                  minHeight: 6,
                                  borderRadius: BorderRadius.circular(3),
                                  color: foreground,
                                  backgroundColor: background,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              share > 0 && share < 0.01 ? '<1%' : '${(share * 100).round()}%',
                              style: context.styles.bodySmall,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Icon(
                    _isOpen ? LucideIcons.chevronUp : LucideIcons.chevronDown,
                    size: 16,
                    color: context.colors.muted,
                  ),
                ],
              ),
            ),
          ),
        ),
        if (_isOpen)
          for (final item in widget.group.items) _Item(item),
      ],
    );
  }
}

class _Item extends ConsumerWidget {
  const _Item(this.item);

  final NetWorthItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final look = lookOfKind(Texts.of(context), item.kind, item.holds);
    return InkWell(
      // What is open with a splitting group is no account.
      onTap: switch (item.groupId) {
        null => () => openPage(context, AccountPage(accountId: item.accountId, name: item.name)),
        _ when !ref.watch(hasSplittingProvider) => null,
        final groupId => () => openPage(context, SplitGroupPage(groupId, name: item.name)),
      },
      child: Padding(
        padding: const EdgeInsets.fromLTRB(64, 8, Sizes.side, 8),
        child: WithEnd(
          end: Amount(item.value, style: context.styles.bodyMedium),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.name, style: context.styles.bodyMedium),
              Text([look.label, ?item.holder].join(', '), style: context.styles.bodySmall),
            ],
          ),
        ),
      ),
    );
  }
}
