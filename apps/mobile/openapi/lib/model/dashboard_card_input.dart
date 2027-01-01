//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DashboardCardInput {
  /// Returns a new [DashboardCardInput] instance.
  DashboardCardInput({
    this.source_ = CardSource.entries,
    this.measure = CardMeasure.spent,
    this.group = CardGroup.category,
    this.split = null,
    this.categories = const [],
    this.tags = const [],
    this.accounts = const [],
    this.search = '',
    this.limit = 8,
    required this.id,
    this.title = '',
    this.look = CardLook.bars,
    this.period = null,
    this.compare = false,
    this.text = '',
    required this.x,
    required this.y,
    required this.w,
    required this.h,
  });

  CardSource source_;

  CardMeasure measure;

  CardGroup group;

  CardSplit? split;

  List<String> categories;

  List<String> tags;

  List<String> accounts;

  String search;

  /// Minimum value: 1
  /// Maximum value: 50
  int limit;

  String id;

  String title;

  CardLook look;

  DashboardPeriod? period;

  bool compare;

  String text;

  /// Minimum value: 0
  /// Maximum value: 11
  int x;

  /// Minimum value: 0
  /// Maximum value: 1000
  int y;

  /// Minimum value: 2
  /// Maximum value: 12
  int w;

  /// Minimum value: 2
  /// Maximum value: 24
  int h;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DashboardCardInput &&
          other.source_ == source_ &&
          other.measure == measure &&
          other.group == group &&
          other.split == split &&
          _deepEquality.equals(other.categories, categories) &&
          _deepEquality.equals(other.tags, tags) &&
          _deepEquality.equals(other.accounts, accounts) &&
          other.search == search &&
          other.limit == limit &&
          other.id == id &&
          other.title == title &&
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
      (source_.hashCode) +
      (measure.hashCode) +
      (group.hashCode) +
      (split == null ? 0 : split!.hashCode) +
      (categories.hashCode) +
      (tags.hashCode) +
      (accounts.hashCode) +
      (search.hashCode) +
      (limit.hashCode) +
      (id.hashCode) +
      (title.hashCode) +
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
      'DashboardCardInput[source_=$source_, measure=$measure, group=$group, split=$split, categories=$categories, tags=$tags, accounts=$accounts, search=$search, limit=$limit, id=$id, title=$title, look=$look, period=$period, compare=$compare, text=$text, x=$x, y=$y, w=$w, h=$h]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'source'] = this.source_;

    json[r'measure'] = this.measure;

    json[r'group'] = this.group;
    if (this.split != null) {
      json[r'split'] = this.split;
    }

    if (this.categories.isNotEmpty) json[r'categories'] = this.categories;

    if (this.tags.isNotEmpty) json[r'tags'] = this.tags;

    if (this.accounts.isNotEmpty) json[r'accounts'] = this.accounts;

    json[r'search'] = this.search;

    json[r'limit'] = this.limit;

    json[r'id'] = this.id;

    json[r'title'] = this.title;

    json[r'look'] = this.look;
    if (this.period != null) {
      json[r'period'] = this.period;
    }

    json[r'compare'] = this.compare;

    json[r'text'] = this.text;

    json[r'x'] = this.x;

    json[r'y'] = this.y;

    json[r'w'] = this.w;

    json[r'h'] = this.h;
    return json;
  }

  /// Returns a new [DashboardCardInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DashboardCardInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "DashboardCardInput[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "DashboardCardInput[id]" has a null value in JSON.');
        assert(json.containsKey(r'x'), 'Required key "DashboardCardInput[x]" is missing from JSON.');
        assert(json[r'x'] != null, 'Required key "DashboardCardInput[x]" has a null value in JSON.');
        assert(json.containsKey(r'y'), 'Required key "DashboardCardInput[y]" is missing from JSON.');
        assert(json[r'y'] != null, 'Required key "DashboardCardInput[y]" has a null value in JSON.');
        assert(json.containsKey(r'w'), 'Required key "DashboardCardInput[w]" is missing from JSON.');
        assert(json[r'w'] != null, 'Required key "DashboardCardInput[w]" has a null value in JSON.');
        assert(json.containsKey(r'h'), 'Required key "DashboardCardInput[h]" is missing from JSON.');
        assert(json[r'h'] != null, 'Required key "DashboardCardInput[h]" has a null value in JSON.');
        return true;
      }());

      return DashboardCardInput(
        source_: CardSource.fromJson(json[r'source']) ?? CardSource.entries,
        measure: CardMeasure.fromJson(json[r'measure']) ?? CardMeasure.spent,
        group: CardGroup.fromJson(json[r'group']) ?? CardGroup.category,
        split: CardSplit.fromJson(json[r'split']) ?? null,
        categories: json[r'categories'] is Iterable
            ? (json[r'categories'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        tags: json[r'tags'] is Iterable ? (json[r'tags'] as Iterable).cast<String>().toList(growable: false) : const [],
        accounts: json[r'accounts'] is Iterable
            ? (json[r'accounts'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        search: mapValueOfType<String>(json, r'search') ?? '',
        limit: mapValueOfType<int>(json, r'limit') ?? 8,
        id: mapValueOfType<String>(json, r'id')!,
        title: mapValueOfType<String>(json, r'title') ?? '',
        look: CardLook.fromJson(json[r'look']) ?? CardLook.bars,
        period: DashboardPeriod.fromJson(json[r'period']) ?? null,
        compare: mapValueOfType<bool>(json, r'compare') ?? false,
        text: mapValueOfType<String>(json, r'text') ?? '',
        x: mapValueOfType<int>(json, r'x')!,
        y: mapValueOfType<int>(json, r'y')!,
        w: mapValueOfType<int>(json, r'w')!,
        h: mapValueOfType<int>(json, r'h')!,
      );
    }
    return null;
  }

  static List<DashboardCardInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DashboardCardInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DashboardCardInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DashboardCardInput> mapFromJson(dynamic json) {
    final map = <String, DashboardCardInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DashboardCardInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DashboardCardInput-objects as value to a dart map
  static Map<String, List<DashboardCardInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DashboardCardInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DashboardCardInput.listFromJson(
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
    'x',
    'y',
    'w',
    'h',
  };
}
