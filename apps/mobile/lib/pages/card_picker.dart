import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_page.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/rewards_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show RewardKind, RewardOffer, SpaceKind;

/// The question behind all rates: which card to use now.
class CardPicker extends ConsumerStatefulWidget {
  const CardPicker({required this.isOnlyOne, super.key});

  /// There is nothing to compare with yet.
  final bool isOnlyOne;

  @override
  ConsumerState<CardPicker> createState() => _CardPickerState();
}

class _CardPickerState extends ConsumerState<CardPicker> {
  late final _shop = TextEditingController()..addListener(() => setState(() {}));
  String _category = '';
  String _amount = '1000';

  @override
  void dispose() {
    _shop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    final own = spaces.where((space) => space.kind == SpaceKind.private).firstOrNull?.id ?? '';
    final names = ref.watch(categoriesProvider(own)).value?.expense ?? const <String>[];
    final amount = parseMoney(_amount) ?? 0;
    return Section(
      title: texts.whichToUse,
      children: [
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              OptionTile<String>(
                icon: _category.isEmpty
                    ? const IconTile(icon: LucideIcons.tag, tint: 0)
                    : CategoryIcon(name: _category, spaceId: own),
                label: texts.forCategory,
                chosen: _category,
                options: [('', texts.anything), for (final name in names) (name, categoryTitle(texts, name))],
                onChosen: (name) => setState(() => _category = name),
              ),
              WordField(label: texts.atShop, controller: _shop, example: texts.swiggy, maxLength: 100),
              NumberField(label: texts.amountIn, text: _amount, onChanged: (text) => setState(() => _amount = text)),
            ],
          ),
        ),
        if (amount > 0)
          LiveAnswer<BestCardQuery, List<RewardOffer>>(
            question: (category: _category, text: _shop.text.trim(), amount: amount),
            providerOf: bestCardsProvider.call,
            builder: (_, offers) => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final (index, offer) in offers.indexed) ...[
                  if (index > 0) const Divider(),
                  _Offer(offer, amount: amount, isBest: index == 0 && offer.worth > 0),
                ],
              ],
            ),
          ),
        if (widget.isOnlyOne)
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Text(texts.compareMore, style: context.styles.bodySmall),
          ),
      ],
    );
  }
}

class _Offer extends StatelessWidget {
  const _Offer(this.offer, {required this.amount, required this.isBest});

  final RewardOffer offer;
  final int amount;
  final bool isBest;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isPoints = offer.kind == RewardKind.points;
    final left = offer.left;
    return Material(
      color: isBest ? context.colors.tones.moved : Colors.transparent,
      child: InkWell(
        onTap: () => openPage(context, AccountPage(accountId: offer.accountId, name: offer.account)),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
          child: Row(
            spacing: 12,
            children: [
              IconTile(
                icon: isBest
                    ? LucideIcons.trophy
                    : isPoints
                    ? LucideIcons.star
                    : LucideIcons.badgePercent,
                tint: isBest ? 3 : 0,
              ),
              Expanded(
                child: WithEnd(
                  end: Column(
                    crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                    children: [
                      Amount(offer.worth, style: context.styles.titleSmall),
                      RewardText(
                        (_, reward) => isPoints ? reward(offer.kind, offer.earned) : shareText(offer.worth / amount, 1),
                        style: context.styles.bodySmall,
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text.rich(
                        TextSpan(
                          text: offer.account,
                          children: [
                            if (isBest)
                              TextSpan(
                                text: '  ${texts.best}',
                                style: context.styles.bodySmall!.copyWith(color: context.colors.accent),
                              ),
                          ],
                        ),
                        style: context.styles.titleSmall,
                      ),
                      RewardText(
                        (_, reward) =>
                            rateLabel(texts, offer.label) +
                            (left == null ? '' : texts.leftLimit(reward(offer.kind, left))),
                        style: context.styles.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
