import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler_api/api.dart';

final _texts = lookupTexts(const Locale('en'));
const List<Sharer> _people = [(key: me, name: 'Asha'), (key: 'b', name: 'Ravi'), (key: 'c', name: 'Priya')];

Shares _typed(ShareWay way, List<String> texts) =>
    Shares(way: way, typed: {for (final (index, text) in texts.indexed) (way, _people[index].key): text});

List<int> _values(Shares shares, int amount) =>
    sharesOf(readShares(_texts, shares, _people, amount), amount).values.toList();

Matcher _says(String text) => throwsA(isA<FormProblem>().having((problem) => problem.text, 'text', contains(text)));

void main() {
  test('gives the paise that cannot be split to the first people', () {
    expect(divide(100, [1, 1, 1]), [34, 33, 33]);
    expect(divide(100, [0, 1, 2]), [0, 34, 66]);
    expect(_values(const Shares(), 10001), [3334, 3334, 3333]);
  });

  test('leaves people out of an equal split', () {
    final split = readShares(_texts, const Shares().toggled('b'), _people, 1000);
    expect(split.personIds, [me, 'c']);
    final nobody = const Shares().toggled(me).toggled('b').toggled('c');
    expect(() => readShares(_texts, nobody, _people, 1000), _says('Choose who'));
  });

  test('takes amounts only when they add up', () {
    expect(_values(_typed(ShareWay.exact, ['1,000', '', '250.50']), 125050), [100000, 0, 25050]);
    expect(() => _values(_typed(ShareWay.exact, ['10']), 1500), _says('₹5 is left'));
    expect(() => _values(_typed(ShareWay.exact, ['20']), 1500), _says('₹5 too much'));
  });

  test('works out percentages and parts', () {
    expect(_values(_typed(ShareWay.percent, ['50', '25', '25']), 1001), [501, 250, 250]);
    expect(() => _values(_typed(ShareWay.percent, ['50', '25']), 1000), _says('come to 75%'));
    // Without a number, someone has one part.
    expect(_values(_typed(ShareWay.parts, ['2', '', '1']), 1000), [500, 250, 250]);
    expect(() => _values(_typed(ShareWay.parts, ['0', '0', '0']), 1000), _says('at least one'));
    expect(() => _values(_typed(ShareWay.parts, ['1001']), 1000), _says('whole numbers'));
  });

  test('lets some pay more or less than the others', () {
    expect(_values(_typed(ShareWay.adjust, ['30', '−30', '']), 30000), [13000, 7000, 10000]);
    expect(() => _values(_typed(ShareWay.adjust, ['400']), 30000), _says('more than the whole'));
    expect(() => _values(_typed(ShareWay.adjust, ['', '-200']), 30000), _says('less than nothing'));
  });

  test('reads back how an expense was split', () {
    SharedEntry entry(List<int> amounts) => SharedEntry(
      id: 's',
      kind: SharedEntryKind.expense,
      date: '2026-12-28',
      description: 'Dinner',
      category: 'Fun',
      amount: 1000,
      paidById: me,
      addedBy: 'Asha',
      money: OwnMoneyState.none,
      shares: [
        for (final (index, amount) in amounts.indexed) SharedEntryShare(personId: _people[index].key, amount: amount),
      ],
    );
    final equal = Shares.of(entry([501, 500]), _people);
    expect(equal.way, ShareWay.equal);
    expect(equal.out, {'c'});
    final exact = Shares.of(entry([700, 300]), _people);
    expect(_values(exact, 1000), [700, 300, 0]);
  });
}
