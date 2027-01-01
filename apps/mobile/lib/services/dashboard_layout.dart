import 'dart:convert';
import 'dart:math';

import 'package:richebutler/services/insights_service.dart' show cardInput;
import 'package:richebutler/utils/ids.dart';
import 'package:richebutler_api/api.dart';

// Where the cards of a dashboard are. It has the same rules as apps/web/src/dashboards/layout.ts, because the browser
// shows the same dashboard on its grid of 12 columns. A phone only keeps the order.

const _columns = 12;
const mostCards = 40;

typedef CardSize = ({int w, int h});
const CardSize smallCard = (w: 3, h: 3);
const CardSize mediumCard = (w: 6, h: 7);
const CardSize tallCard = (w: 4, h: 10);
const CardSize wideCard = (w: 12, h: 7);

extension CopyOfDashboard on Dashboard {
  /// Another one like it, with something changed.
  Dashboard changed(void Function(Dashboard dashboard) change) {
    final copy = Dashboard.fromJson(jsonDecode(jsonEncode(toJson())))!;
    change(copy);
    return copy;
  }
}

extension CopyOfCard on DashboardCard {
  /// Another one like it, with something changed.
  DashboardCard changed(void Function(DashboardCard card) change) {
    final copy = DashboardCard.fromJson(jsonDecode(jsonEncode(toJson())))!;
    change(copy);
    return copy;
  }

  bool overlaps(DashboardCard other) =>
      x < other.x + other.w && other.x < x + w && y < other.y + other.h && other.y < y + h;
}

List<DashboardCard> inOrder(List<DashboardCard> cards) => _sorted(cards, (a, b) => a.y != b.y ? a.y - b.y : a.x - b.x);

/// Those that are equal stay in their order, which the sort of Dart does not promise.
List<DashboardCard> _sorted(List<DashboardCard> cards, int Function(DashboardCard a, DashboardCard b) compare) {
  final places = [for (final (index, card) in cards.indexed) (index, card)];
  places.sort((a, b) {
    final order = compare(a.$2, b.$2);
    return order == 0 ? a.$1 - b.$1 : order;
  });
  return [for (final (_, card) in places) card];
}

/// Moves cards that overlap out of the way, and everything up as far as it goes.
List<DashboardCard> tidied(List<DashboardCard> cards) {
  final inside = [for (final card in cards) card.changed((card) => card.x = min(card.x, _columns - card.w))];
  final placed = <DashboardCard>[];
  for (final card in inOrder(inside)) {
    card.y = min(card.y, bottomOf(placed));
    while (card.y > 0) {
      card.y--;
      if (_firstTaken(placed, card) == null) continue;
      card.y++;
      break;
    }
    for (var inTheWay = _firstTaken(placed, card); inTheWay != null; inTheWay = _firstTaken(placed, card)) {
      card.y = inTheWay.y + inTheWay.h;
    }
    placed.add(card);
  }
  return inside;
}

DashboardCard? _firstTaken(List<DashboardCard> placed, DashboardCard card) =>
    placed.where((other) => other.overlaps(card)).firstOrNull;

/// Puts cards side by side, in order, starting a new row when one does not fit.
List<DashboardCard> flowed(List<DashboardCard> cards) {
  var (x, y, tallest) = (0, 0, 0);
  final next = <DashboardCard>[];
  for (final card in cards) {
    if (x + card.w > _columns) (x, y, tallest) = (0, y + tallest, 0);
    next.add(
      card.changed(
        (card) => card
          ..x = x
          ..y = y,
      ),
    );
    x += card.w;
    tallest = max(tallest, card.h);
  }
  return tidied(next);
}

/// One place earlier or later.
List<DashboardCard> moved(List<DashboardCard> cards, String id, int by) {
  final order = inOrder(cards);
  final from = order.indexWhere((card) => card.id == id);
  final to = from + by;
  if (from < 0 || to < 0 || to >= order.length) return cards;
  order.insert(to, order.removeAt(from));
  return flowed(order);
}

/// New cards go below everything else.
int bottomOf(List<DashboardCard> cards) => cards.fold(0, (bottom, card) => max(bottom, card.y + card.h));

/// Puts in one that was changed or is new. It gets the place it asks for, and the others make room.
List<DashboardCard> withCard(List<DashboardCard> cards, DashboardCard card) =>
    tidied(_sorted([card, ...cards.where((other) => other.id != card.id)], (a, b) => a.y - b.y));

DashboardCard newCard({
  CardSource source = CardSource.entries,
  CardMeasure measure = CardMeasure.spent,
  CardGroup group = CardGroup.category,
  CardSplit? split,
  CardLook look = CardLook.bars,
  DashboardPeriod? period,
  bool compare = false,
  int limit = 8,
  CardSize size = mediumCard,
  int y = 0,
}) => DashboardCard(
  id: newId(),
  title: '',
  source_: source,
  measure: measure,
  group: group,
  split: split,
  search: '',
  limit: limit,
  look: look,
  period: period,
  compare: compare,
  text: '',
  x: 0,
  y: y,
  w: size.w,
  h: size.h,
);

/// The same as in the browser.
DashboardInput exampleDashboard(String name) {
  DashboardCard number(CardMeasure measure) =>
      newCard(measure: measure, group: CardGroup.none, look: CardLook.number, size: (w: 4, h: 3), compare: true);
  return DashboardInput(
    name: name,
    cards: [
      for (final card in flowed([
        number(CardMeasure.spent),
        number(CardMeasure.received),
        number(CardMeasure.kept),
        newCard(
          group: CardGroup.month,
          split: CardSplit.category,
          look: CardLook.columns,
          period: DashboardPeriod.last6Months,
          size: (w: 8, h: 7),
        ),
        newCard(look: CardLook.donut, limit: 6, size: (w: 4, h: 7)),
        newCard(group: CardGroup.payee, limit: 10),
        newCard(source: CardSource.netWorth, look: CardLook.area, period: DashboardPeriod.last12Months),
      ]))
        cardInput(card),
    ],
  );
}

bool isTime(CardGroup group) =>
    const {CardGroup.day, CardGroup.week, CardGroup.month, CardGroup.weekday}.contains(group);

/// Only looks that can say what the question asks for. The same as in apps/web/src/dashboards/words.ts.
List<CardLook> looksFor(DashboardCard card) {
  const withTime = [CardLook.table, CardLook.number];
  if (card.source_ == CardSource.text) return const [CardLook.number];
  if (card.source_ == CardSource.netWorth) {
    return const [CardLook.line, CardLook.area, CardLook.columns, CardLook.number, CardLook.table];
  }
  if (card.group == CardGroup.none) return const [CardLook.number];
  if (card.group == CardGroup.weekday) return const [CardLook.columns, CardLook.bars, ...withTime];
  if (isTime(card.group)) return const [CardLook.columns, CardLook.line, CardLook.area, ...withTime];
  // A ring shows parts of a whole, which averages and leftovers are not.
  // Neither are tags, because one payment can have several.
  final isWhole =
      card.split == null &&
      card.group != CardGroup.tag &&
      card.measure != CardMeasure.average &&
      card.measure != CardMeasure.kept;
  return [CardLook.bars, CardLook.columns, if (isWhole) CardLook.donut, ...withTime];
}

List<CardGroup> groupsFor(CardMeasure measure) => [
  for (final group in CardGroup.values)
    if (group != CardGroup.unknownDefaultOpenApi &&
        (measure != CardMeasure.kept || (group != CardGroup.category && group != CardGroup.payee)))
      group,
];

List<CardSplit> splitsFor(DashboardCard card) => [
  if (card.source_ == CardSource.entries && card.group != CardGroup.none && card.measure != CardMeasure.average)
    for (final split in CardSplit.values)
      if (split != CardSplit.unknownDefaultOpenApi &&
          split.toJson() != card.group.toJson() &&
          !(card.measure == CardMeasure.kept && split == CardSplit.category))
        split,
];

/// Changes made to one part of a question can make another part impossible. This keeps the rest that still fits.
DashboardCard repaired(DashboardCard card) => card.changed((next) {
  if (!groupsFor(next.measure).contains(next.group)) next.group = CardGroup.month;
  if (!splitsFor(next).contains(next.split)) next.split = null;
  final looks = looksFor(next);
  if (!looks.contains(next.look)) next.look = looks.first;
});

/// What the server calls everything that is left over.
const leftOver = 'Other';

/// Checked for colour blindness in this order, on the surfaces of both themes.
const _slots = 8;

/// The place in the palette for each of some names. It comes from the order of [all], not from the amounts, so
/// "Travel" has one colour on the whole page and keeps it when the numbers change. Two that would get the same one are
/// told apart.
Map<String, int> slotsOf(List<String> names, List<String> all) {
  int compare(String a, String b) {
    final order = a.toLowerCase().compareTo(b.toLowerCase());
    return order == 0 ? b.compareTo(a) : order;
  }

  final known = {...all, ...names}.toList()..sort(compare);
  final slots = <String, int>{};
  final taken = <int>{};
  for (final (index, name) in known.indexed) {
    if (name == leftOver || !names.contains(name) || taken.length == _slots) continue;
    var slot = index % _slots;
    while (taken.contains(slot)) {
      slot = (slot + 1) % _slots;
    }
    taken.add(slot);
    slots[name] = slot;
  }
  return slots;
}
