//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DashboardCard {
  /// Returns a new [DashboardCard] instance.
  DashboardCard({
    required this.id,
    required this.title,
    required this.source_,
    required this.measure,
    required this.group,
    required this.split,
    this.categories = const [],
    this.tags = const [],
    this.accounts = const [],
    required this.search,
    required this.limit,
    required this.look,
    required this.period,
    required this.compare,
    required this.text,
    required this.x,
    required this.y,
    required this.w,
    required this.h,
  });

  String id;

  /// Empty for a name made from what it shows.
  String title;

  CardSource source_;

  CardMeasure measure;

  CardGroup group;

  CardSplit? split;

  List<String> categories;

  List<String> tags;

  List<String> accounts;

  String search;

  int limit;

  CardLook look;

  /// Empty to follow the dashboard.
  DashboardPeriod? period;

  bool compare;

  String text;

  int x;

  int y;

  int w;

  int h;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DashboardCard &&
          other.id == id &&
          other.title == title &&
          other.source_ == source_ &&
          other.measure == measure &&
          other.group == group &&
          other.split == split &&
          _deepEquality.equals(other.categories, categories) &&
          _deepEquality.equals(other.tags, tags) &&
          _deepEquality.equals(other.accounts, accounts) &&
          other.search == search &&
          other.limit == limit &&
          other.look == look &&
          other.period == period &&
          other.compare == compare &&
          other.text == text &&
          other.x == x &&
          other.y == y &&
          other.w == w &&
          other.h == h;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (title.hashCode) +
      (source_.hashCode) +
      (measure.hashCode) +
      (group.hashCode) +
      (split == null ? 0 : split!.hashCode) +
      (categories.hashCode) +
      (tags.hashCode) +
      (accounts.hashCode) +
      (search.hashCode) +
      (limit.hashCode) +
      (look.hashCode) +
      (period == null ? 0 : period!.hashCode) +
      (compare.hashCode) +
      (text.hashCode) +
      (x.hashCode) +
      (y.hashCode) +
      (w.hashCode) +
      (h.hashCode);

  @override
  String toString() =>
      'DashboardCard[id=$id, title=$title, source_=$source_, measure=$measure, group=$group, split=$split, categories=$categories, tags=$tags, accounts=$accounts, search=$search, limit=$limit, look=$look, period=$period, compare=$compare, text=$text, x=$x, y=$y, w=$w, h=$h]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'title'] = this.title;

    json[r'source'] = this.source_;

    json[r'measure'] = this.measure;

    json[r'group'] = this.group;
    if (this.split != null) {
      json[r'split'] = this.split;
    } else {
      json[r'split'] = null;
    }

    json[r'categories'] = this.categories;

    json[r'tags'] = this.tags;

    json[r'accounts'] = this.accounts;

    json[r'search'] = this.search;

    json[r'limit'] = this.limit;

    json[r'look'] = this.look;
    if (this.period != null) {
      json[r'period'] = this.period;
    } else {
      json[r'period'] = null;
    }

    json[r'compare'] = this.compare;

    json[r'text'] = this.text;

    json[r'x'] = this.x;

    json[r'y'] = this.y;

    json[r'w'] = this.w;

    json[r'h'] = this.h;
    return json;
  }

  /// Returns a new [DashboardCard] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DashboardCard? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "DashboardCard[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "DashboardCard[id]" has a null value in JSON.');
        assert(json.containsKey(r'title'), 'Required key "DashboardCard[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "DashboardCard[title]" has a null value in JSON.');
        assert(json.containsKey(r'source'), 'Required key "DashboardCard[source]" is missing from JSON.');
        assert(json[r'source'] != null, 'Required key "DashboardCard[source]" has a null value in JSON.');
        assert(json.containsKey(r'measure'), 'Required key "DashboardCard[measure]" is missing from JSON.');
        assert(json[r'measure'] != null, 'Required key "DashboardCard[measure]" has a null value in JSON.');
        assert(json.containsKey(r'group'), 'Required key "DashboardCard[group]" is missing from JSON.');
        assert(json[r'group'] != null, 'Required key "DashboardCard[group]" has a null value in JSON.');
        assert(json.containsKey(r'split'), 'Required key "DashboardCard[split]" is missing from JSON.');
        assert(json.containsKey(r'categories'), 'Required key "DashboardCard[categories]" is missing from JSON.');
        assert(json[r'categories'] != null, 'Required key "DashboardCard[categories]" has a null value in JSON.');
        assert(json.containsKey(r'tags'), 'Required key "DashboardCard[tags]" is missing from JSON.');
        assert(json[r'tags'] != null, 'Required key "DashboardCard[tags]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "DashboardCard[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "DashboardCard[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'search'), 'Required key "DashboardCard[search]" is missing from JSON.');
        assert(json[r'search'] != null, 'Required key "DashboardCard[search]" has a null value in JSON.');
        assert(json.containsKey(r'limit'), 'Required key "DashboardCard[limit]" is missing from JSON.');
        assert(json[r'limit'] != null, 'Required key "DashboardCard[limit]" has a null value in JSON.');
        assert(json.containsKey(r'look'), 'Required key "DashboardCard[look]" is missing from JSON.');
        assert(json[r'look'] != null, 'Required key "DashboardCard[look]" has a null value in JSON.');
        assert(json.containsKey(r'period'), 'Required key "DashboardCard[period]" is missing from JSON.');
        assert(json.containsKey(r'compare'), 'Required key "DashboardCard[compare]" is missing from JSON.');
        assert(json[r'compare'] != null, 'Required key "DashboardCard[compare]" has a null value in JSON.');
        assert(json.containsKey(r'text'), 'Required key "DashboardCard[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "DashboardCard[text]" has a null value in JSON.');
        assert(json.containsKey(r'x'), 'Required key "DashboardCard[x]" is missing from JSON.');
        assert(json[r'x'] != null, 'Required key "DashboardCard[x]" has a null value in JSON.');
        assert(json.containsKey(r'y'), 'Required key "DashboardCard[y]" is missing from JSON.');
        assert(json[r'y'] != null, 'Required key "DashboardCard[y]" has a null value in JSON.');
        assert(json.containsKey(r'w'), 'Required key "DashboardCard[w]" is missing from JSON.');
        assert(json[r'w'] != null, 'Required key "DashboardCard[w]" has a null value in JSON.');
        assert(json.containsKey(r'h'), 'Required key "DashboardCard[h]" is missing from JSON.');
        assert(json[r'h'] != null, 'Required key "DashboardCard[h]" has a null value in JSON.');
        return true;
      }());

      return DashboardCard(
        id: mapValueOfType<String>(json, r'id')!,
        title: mapValueOfType<String>(json, r'title')!,
        source_: CardSource.fromJson(json[r'source'])!,
        measure: CardMeasure.fromJson(json[r'measure'])!,
        group: CardGroup.fromJson(json[r'group'])!,
        split: CardSplit.fromJson(json[r'split']),
        categories: json[r'categories'] is Iterable
            ? (json[r'categories'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        tags: json[r'tags'] is Iterable ? (json[r'tags'] as Iterable).cast<String>().toList(growable: false) : const [],
        accounts: json[r'accounts'] is Iterable
            ? (json[r'accounts'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        search: mapValueOfType<String>(json, r'search')!,
        limit: mapValueOfType<int>(json, r'limit')!,
        look: CardLook.fromJson(json[r'look'])!,
        period: DashboardPeriod.fromJson(json[r'period']),
        compare: mapValueOfType<bool>(json, r'compare')!,
        text: mapValueOfType<String>(json, r'text')!,
        x: mapValueOfType<int>(json, r'x')!,
        y: mapValueOfType<int>(json, r'y')!,
        w: mapValueOfType<int>(json, r'w')!,
        h: mapValueOfType<int>(json, r'h')!,
      );
    }
    return null;
  }

  static List<DashboardCard> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DashboardCard>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DashboardCard.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DashboardCard> mapFromJson(dynamic json) {
    final map = <String, DashboardCard>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DashboardCard.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DashboardCard-objects as value to a dart map
  static Map<String, List<DashboardCard>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DashboardCard>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DashboardCard.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'title',
    'source',
    'measure',
    'group',
    'split',
    'categories',
    'tags',
    'accounts',
    'search',
    'limit',
    'look',
    'period',
    'compare',
    'text',
    'x',
    'y',
    'w',
    'h',
  };
}
