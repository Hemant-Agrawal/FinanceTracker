import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler_api/api.dart' show Account, AccountHolds, AccountKind, NewPlaceInput, Space;

/// An investment account that is not there yet. The server makes it together with what goes into it.
class NewAccount extends Account {
  NewAccount(Space space, {required super.name, required super.holds})
    : super(
        id: 'new:${space.id}',
        spaceId: space.id,
        spaceName: space.name,
        kind: AccountKind.investment,
        holder: null,
        balance: 0,
        foreign: null,
        canEdit: true,
        lockedUntil: null,
      );
}

/// What to send: one of the two is always empty.
extension InvestmentPlace on Account {
  String? get placeId => this is NewAccount ? null : id;
  NewPlaceInput? get newPlace => this is NewAccount ? NewPlaceInput(spaceId: spaceId, name: name) : null;
}

/// Where funds or stocks can go: accounts that hold some already, then those with only a balance, then a new one in
/// each space. Empty until the accounts are loaded. The same as in apps/web/src/pages/investment-place.tsx.
List<Account> placesFor(
  WidgetRef ref,
  List<Account>? accounts,
  AccountHolds holds,
  String newName, {
  Set<String> used = const {},
}) {
  if (accounts == null) return const [];
  final usable = [
    for (final account in accounts)
      if (account.canEdit &&
          account.kind == AccountKind.investment &&
          (account.holds == null || account.holds == holds) &&
          !used.contains(account.id))
        account,
  ];
  return [
    ...usable.where((account) => account.holds == holds),
    ...usable.where((account) => account.holds == null),
    for (final space in editableSpaces(ref)) NewAccount(space, name: newName, holds: holds),
  ];
}

/// The one to begin with: a new one when there is no other. Anything else is for the person to say.
Account? soleBeginning(List<Account> places) =>
    places.every((place) => place is NewAccount) ? places.firstOrNull : null;

/// Asks where funds or stocks go, and says when that is a new account.
class PlaceTile extends StatelessWidget {
  const PlaceTile({
    required this.label,
    required this.place,
    required this.places,
    required this.onChosen,
    this.hint,
    this.isFixed = false,
    super.key,
  });

  final String label;
  final Account? place;
  final List<Account> places;
  final ValueChanged<Account> onChosen;
  final String? hint;
  final bool isFixed;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final plain = [
      for (final account in places)
        if (account.holds == null && account.balance != 0) account.name,
    ];
    final about = switch (place) {
      NewAccount() || null when plain.isNotEmpty => texts.sameMoney(plain.join(', ')),
      NewAccount() => texts.newPlaceText,
      _ => hint,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        AccountTile(
          label: label,
          empty: texts.chooseTheAccount,
          account: place,
          accounts: places,
          isFixed: isFixed,
          onChosen: (id) => onChosen(places.firstWhere((account) => account.id == id)),
        ),
        if (about != null) Text(about, style: context.styles.bodySmall),
      ],
    );
  }
}
