import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Transaction, TransactionType;

/// What people can choose for a category in the browser, by the name that is saved.
/// The same list as in apps/web/src/ui/category-icons.tsx.
const categoryPictures = {
  'receipt': LucideIcons.receipt,
  'utensils': LucideIcons.utensils,
  'coffee': LucideIcons.coffee,
  'basket': LucideIcons.shoppingBasket,
  'bag': LucideIcons.shoppingBag,
  'shirt': LucideIcons.shirt,
  'house': LucideIcons.house,
  'sofa': LucideIcons.sofa,
  'wrench': LucideIcons.wrench,
  'bulb': LucideIcons.lightbulb,
  'droplet': LucideIcons.droplet,
  'flame': LucideIcons.flame,
  'wifi': LucideIcons.wifi,
  'phone': LucideIcons.smartphone,
  'tv': LucideIcons.tv,
  'fuel': LucideIcons.fuel,
  'car': LucideIcons.car,
  'bike': LucideIcons.bike,
  'train': LucideIcons.tramFront,
  'plane': LucideIcons.plane,
  'hotel': LucideIcons.bedDouble,
  'heart': LucideIcons.heartPulse,
  'pill': LucideIcons.pill,
  'dumbbell': LucideIcons.dumbbell,
  'scissors': LucideIcons.scissors,
  'baby': LucideIcons.baby,
  'school': LucideIcons.graduationCap,
  'book': LucideIcons.bookOpen,
  'paw': LucideIcons.pawPrint,
  'plant': LucideIcons.sprout,
  'gift': LucideIcons.gift,
  'party': LucideIcons.partyPopper,
  'ticket': LucideIcons.ticket,
  'music': LucideIcons.music,
  'game': LucideIcons.gamepad2,
  'donation': LucideIcons.handHeart,
  'people': LucideIcons.users,
  'shield': LucideIcons.shieldCheck,
  'bank': LucideIcons.landmark,
  'piggy': LucideIcons.piggyBank,
  'percent': LucideIcons.percent,
  'coins': LucideIcons.coins,
  'work': LucideIcons.briefcaseBusiness,
  'laptop': LucideIcons.laptop,
  'other': LucideIcons.shapes,
  'tag': LucideIcons.tag,
};

/// The pictures and tints of the categories a space starts with.
const _standard = {
  'Bills': ('receipt', 0),
  'Eating out': ('utensils', 2),
  'Fuel': ('fuel', 4),
  'Fun': ('ticket', 3),
  'Groceries': ('basket', 1),
  'Health': ('heart', 4),
  'Home': ('house', 5),
  'Other spending': ('other', 0),
  'Shopping': ('bag', 3),
  'Travel': ('train', 5),
  'Interest': ('percent', 1),
  'Other income': ('coins', 1),
  'Salary': ('work', 1),
};

/// The same number for the same name everywhere, also in the browser.
int tintNumber(String text) =>
    text.trim().toLowerCase().runes.fold(0, (sum, character) => (sum * 31 + character) % 997) % 6;

/// What a category has without a picture of its own.
String usualPicture(String? standardName) => _standard[standardName]?.$1 ?? 'tag';

/// What a picture shows, for people who hear the page.
String pictureName(Texts texts, String picture) => switch (picture) {
  'receipt' => texts.pictureReceipt,
  'utensils' => texts.pictureUtensils,
  'coffee' => texts.pictureCoffee,
  'basket' => texts.pictureBasket,
  'bag' => texts.pictureBag,
  'shirt' => texts.pictureShirt,
  'house' => texts.pictureHouse,
  'sofa' => texts.pictureSofa,
  'wrench' => texts.pictureWrench,
  'bulb' => texts.pictureBulb,
  'droplet' => texts.pictureDroplet,
  'flame' => texts.pictureFlame,
  'wifi' => texts.pictureWifi,
  'phone' => texts.picturePhone,
  'tv' => texts.pictureTv,
  'fuel' => texts.pictureFuel,
  'car' => texts.pictureCar,
  'bike' => texts.pictureBike,
  'train' => texts.pictureTrain,
  'plane' => texts.picturePlane,
  'hotel' => texts.pictureHotel,
  'heart' => texts.pictureHeart,
  'pill' => texts.picturePill,
  'dumbbell' => texts.pictureDumbbell,
  'scissors' => texts.pictureScissors,
  'baby' => texts.pictureBaby,
  'school' => texts.pictureSchool,
  'book' => texts.pictureBook,
  'paw' => texts.picturePaw,
  'plant' => texts.picturePlant,
  'gift' => texts.pictureGift,
  'party' => texts.pictureParty,
  'ticket' => texts.pictureTicket,
  'music' => texts.pictureMusic,
  'game' => texts.pictureGame,
  'donation' => texts.pictureDonation,
  'people' => texts.picturePeople,
  'shield' => texts.pictureShield,
  'bank' => texts.pictureBank,
  'piggy' => texts.picturePiggy,
  'percent' => texts.picturePercent,
  'coins' => texts.pictureCoins,
  'work' => texts.pictureWork,
  'laptop' => texts.pictureLaptop,
  'other' => texts.pictureOther,
  'tag' => texts.pictureTag,
  _ => picture,
};

/// A small picture for a category.
class CategoryIcon extends ConsumerWidget {
  const CategoryIcon({required this.name, required this.spaceId, this.picture, super.key});

  final String name;

  /// Empty for a number that is about several spaces. Then any of them may know its picture.
  final String? spaceId;

  /// One that is not saved yet. Empty for the one it has.
  final String? picture;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pictures = ref.watch(categoryPicturesProvider);
    final (own, standardName) =
        (spaceId == null
            ? pictures.entries.where((entry) => entry.key.$2 == name).firstOrNull?.value
            : pictures[(spaceId, name)]) ??
        (null, null);
    final standard = _standard[standardName ?? name];
    return IconTile(
      icon: categoryPictures[picture ?? own ?? standard?.$1] ?? LucideIcons.tag,
      tint: _standard[name]?.$2 ?? tintNumber(name),
    );
  }
}

/// The picture of a transaction: its category, or arrows for money that only moved.
class EntryIcon extends StatelessWidget {
  const EntryIcon(this.row, {super.key});

  final Transaction row;

  @override
  Widget build(BuildContext context) => switch (row.type) {
    TransactionType.transfer => const IconTile(icon: LucideIcons.arrowLeftRight, tint: 5),
    TransactionType.opening => const IconTile(icon: LucideIcons.indianRupee, tint: 2),
    _ => CategoryIcon(name: row.category, spaceId: row.spaceId),
  };
}
