import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/form_page.dart' show FormProblem;
import 'package:richebutler_api/api.dart' show SharedEntry, SplitInput, SplitPartInput;

/// Whoever is signed in, before it is known who they are in a group.
const me = 'me';

typedef Sharer = ({String key, String name});

/// How an expense is divided. [percent] and [adjust] are worked out here, and sent as amounts.
enum ShareWay { equal, exact, percent, parts, adjust }

/// What was chosen and typed for each person. Each way keeps its own, so nothing is lost while someone compares them.
class Shares {
  const Shares({this.way = ShareWay.equal, this.out = const {}, this.typed = const {}});

  /// Those of an entry that is there. Shares that differ by a paisa at most were split equally.
  factory Shares.of(SharedEntry entry, List<Sharer> people) {
    final amounts = {for (final share in entry.shares) share.personId: share.amount};
    final sorted = [...amounts.values]..sort();
    return Shares(
      way: sorted.isEmpty || sorted.last - sorted.first <= 1 ? ShareWay.equal : ShareWay.exact,
      out: {
        for (final person in people)
          if (!amounts.containsKey(person.key)) person.key,
      },
      typed: {for (final MapEntry(:key, :value) in amounts.entries) (ShareWay.exact, key): typedMoney(value)},
    );
  }

  final ShareWay way;

  /// People left out of an equal split.
  final Set<String> out;
  final Map<(ShareWay, String), String> typed;

  String textOf(String key) => typed[(way, key)] ?? '';

  Shares withWay(ShareWay way) => Shares(way: way, out: out, typed: typed);

  Shares toggled(String key) =>
      Shares(way: way, out: out.contains(key) ? ({...out}..remove(key)) : {...out, key}, typed: typed);

  Shares withText(String key, String text) => Shares(way: way, out: out, typed: {...typed, (way, key): text});
}

/// Paise that cannot be split go to the first people, one each, as on the server.
List<int> divide(int amount, List<int> weights) {
  final whole = weights.fold(0, (sum, weight) => sum + weight);
  final shares = [for (final weight in weights) amount * weight ~/ whole];
  var left = amount - shares.fold(0, (sum, share) => sum + share);
  return [
    for (final (index, share) in shares.indexed) left > 0 && weights[index] > 0 && left-- > 0 ? share + 1 : share,
  ];
}

int _sum(Iterable<int> values) => values.fold(0, (sum, value) => sum + value);

/// Also below zero, with any kind of minus.
int? _readExtra(String text) {
  final clean = text.trim().replaceFirst(RegExp('^[−–]'), '-');
  if (clean.isEmpty) return 0;
  final size = parseMoney(clean.replaceFirst(RegExp('^[-+]'), ''));
  return size == null ? null : (clean.startsWith('-') ? -size : size);
}

/// The chosen split. What is still wrong with it comes as a [FormProblem].
SplitInput readShares(Texts texts, Shares shares, List<Sharer> people, int amount) {
  Never problem(String text) => throw FormProblem(text);
  SplitInput parts(String type, List<int> values) => SplitInput(
    type: type,
    parts: [for (final (index, person) in people.indexed) SplitPartInput(personId: person.key, value: values[index])],
  );
  List<int> amounts(String bad) => [
    for (final person in people)
      switch (shares.textOf(person.key).trim()) {
        '' => 0,
        final text => parseMoney(text) ?? problem(bad),
      },
  ];
  switch (shares.way) {
    case ShareWay.equal:
      final personIds = [
        for (final person in people)
          if (!shares.out.contains(person.key)) person.key,
      ];
      return personIds.isEmpty ? problem(texts.chooseWhoShares) : SplitInput(type: 'equal', personIds: personIds);
    case ShareWay.parts:
      final values = [
        for (final person in people)
          switch (shares.textOf(person.key).trim()) {
            '' => 1,
            final text => int.tryParse(text) ?? -1,
          },
      ];
      if (values.any((value) => value < 0 || value > 1000)) problem(texts.wholeParts);
      return _sum(values) == 0 ? problem(texts.onePart) : parts('parts', values);
    case ShareWay.percent:
      final values = amounts(texts.percentBad);
      final total = _sum(values);
      if (total != 10000) problem(texts.percentSum(typedMoney(total)));
      return parts('exact', divide(amount, values));
    case ShareWay.adjust:
      final extras = [
        for (final person in people) _readExtra(shares.textOf(person.key)) ?? problem(texts.eachAmountBad),
      ];
      final base = amount - _sum(extras);
      if (base < 0) problem(texts.moreThanWhole);
      final same = divide(base, [for (final _ in people) 1]);
      final values = [for (final (index, value) in same.indexed) value + extras[index]];
      return values.any((value) => value < 0) ? problem(texts.lessThanNothing) : parts('exact', values);
    case ShareWay.exact:
      final values = amounts(texts.eachAmountBad);
      final left = amount - _sum(values);
      if (left != 0) problem(texts.sharesSum(formatMoney(left.abs()), left > 0 ? texts.isLeft : texts.tooMuch));
      return parts('exact', values);
  }
}

/// About what each person pays. The server decides who gets the last paisa. Nothing while the split is not right.
Map<String, int> sharesOf(SplitInput split, int amount) {
  if (split.type == 'equal') {
    final values = divide(amount, [for (final _ in split.personIds) 1]);
    return {for (final (index, key) in split.personIds.indexed) key: values[index]};
  }
  final weights = [for (final part in split.parts) part.value];
  final values = split.type == 'exact' ? weights : divide(amount, weights);
  return {for (final (index, part) in split.parts.indexed) part.personId: values[index]};
}
