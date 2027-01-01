import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/widgets/plot.dart';
import 'package:richebutler_api/api.dart';

// The same cases as in apps/web/src/dashboards/layout.test.ts and colours.test.ts.
void main() {
  DashboardCard card(String id, int x, int y, int w, int h) => newCard(size: (w: w, h: h)).changed(
    (card) => card
      ..id = id
      ..x = x
      ..y = y,
  );
  List<(String, int, int)> places(List<DashboardCard> cards) => [for (final card in cards) (card.id, card.x, card.y)];

  test('cards move up into free room, and out of the way of each other', () {
    expect(places(tidied([card('a', 0, 5, 6, 3), card('b', 0, 20, 6, 3)])), [('a', 0, 0), ('b', 0, 3)]);
    expect(places(tidied([card('a', 0, 0, 6, 3), card('b', 3, 0, 6, 3)])), [('a', 0, 0), ('b', 3, 3)]);
    expect(places(tidied([card('a', 9, 0, 6, 3)])), [('a', 6, 0)]);
  });

  test('cards stand side by side until a row is full', () {
    final cards = flowed([card('a', 0, 0, 6, 3), card('b', 0, 0, 6, 5), card('c', 0, 0, 4, 2)]);
    expect(places(cards), [('a', 0, 0), ('b', 6, 0), ('c', 0, 3)]);
    expect(bottomOf(cards), 5);
  });

  test('a card changes its place with the next one', () {
    final cards = [card('a', 0, 0, 12, 3), card('b', 0, 3, 12, 3), card('c', 0, 6, 12, 3)];
    expect(inOrder(moved(cards, 'c', -1)).map((card) => card.id), ['a', 'c', 'b']);
    expect(moved(cards, 'a', -1), cards);
  });

  test('a changed card gets the place it asks for', () {
    final cards = [card('a', 0, 0, 6, 3), card('b', 6, 0, 6, 3)];
    expect(places(withCard(cards, card('b', 0, 0, 12, 3))), [('b', 0, 0), ('a', 0, 3)]);
  });

  test('what no longer fits a question is left out of it', () {
    final kept = repaired(newCard(measure: CardMeasure.kept, split: CardSplit.category, look: CardLook.donut));
    expect((kept.group, kept.split, kept.look), (CardGroup.month, null, CardLook.columns));
    final split = repaired(newCard(split: CardSplit.category));
    expect(split.split, isNull);
    final worth = repaired(newCard(source: CardSource.netWorth, look: CardLook.donut, split: CardSplit.tag));
    expect((worth.look, worth.split), (CardLook.line, null));
  });

  test('a name keeps its colour, and no two have the same one', () {
    final all = ['Bills', 'Food', 'Travel', for (var i = 0; i < 8; i++) 'X$i'];
    expect(slotsOf(['Travel', 'Bills'], all), {'Bills': 0, 'Travel': 2});
    expect(slotsOf(['Travel'], all), {'Travel': 2});
    final many = slotsOf([...all, leftOver], all);
    expect(many.length, 8);
    expect(many.values.toSet().length, 8);
    expect(many[leftOver], isNull);
  });

  test('the lines of an axis are round numbers', () {
    expect(<double>[0.7, 1, 1.4, 3, 7, 1234].map(roundStep), [1, 1, 2, 5, 10, 2000]);
  });
}
