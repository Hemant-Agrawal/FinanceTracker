//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CardQueryInput {
  /// Returns a new [CardQueryInput] instance.
  CardQueryInput({
    this.source_ = CardSource.entries,
    this.measure = CardMeasure.spent,
    this.group = CardGroup.category,
    this.split = null,
    this.categories = const [],
    this.tags = const [],
    this.accounts = const [],
    this.search = '',
    this.limit = 8,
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

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardQueryInput &&
          other.source_ == source_ &&
          other.measure == measure &&
          other.group == group &&
          other.split == split &&
          _deepEquality.equals(other.categories, categories) &&
          _deepEquality.equals(other.tags, tags) &&
          _deepEquality.equals(other.accounts, accounts) &&
          other.search == search &&
          other.limit == limit;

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
      (limit.hashCode);

  @override
  String toString() =>
      'CardQueryInput[source_=$source_, measure=$measure, group=$group, split=$split, categories=$categories, tags=$tags, accounts=$accounts, search=$search, limit=$limit]';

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
    return json;
  }

  /// Returns a new [CardQueryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardQueryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return CardQueryInput(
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
      );
    }
    return null;
  }

  static List<CardQueryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardQueryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardQueryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardQueryInput> mapFromJson(dynamic json) {
    final map = <String, CardQueryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardQueryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardQueryInput-objects as value to a dart map
  static Map<String, List<CardQueryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardQueryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardQueryInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
