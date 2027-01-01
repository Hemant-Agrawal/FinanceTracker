//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FriendEntry {
  /// Returns a new [FriendEntry] instance.
  FriendEntry({
    required this.id,
    required this.kind,
    required this.date,
    required this.description,
    required this.category,
    required this.amount,
    required this.paidByMe,
    required this.effect,
    required this.group,
  });

  String id;

  SharedEntryKind kind;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  String category;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  bool paidByMe;

  /// What they owe more because of it. Below zero, what is owed to them more.
  int effect;

  SharedGroup group;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FriendEntry &&
          other.id == id &&
          other.kind == kind &&
          other.date == date &&
          other.description == description &&
          other.category == category &&
          other.amount == amount &&
          other.paidByMe == paidByMe &&
          other.effect == effect &&
          other.group == group;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (kind.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (category.hashCode) +
      (amount.hashCode) +
      (paidByMe.hashCode) +
      (effect.hashCode) +
      (group.hashCode);

  @override
  String toString() =>
      'FriendEntry[id=$id, kind=$kind, date=$date, description=$description, category=$category, amount=$amount, paidByMe=$paidByMe, effect=$effect, group=$group]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'kind'] = this.kind;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'category'] = this.category;

    json[r'amount'] = this.amount;

    json[r'paidByMe'] = this.paidByMe;

    json[r'effect'] = this.effect;

    json[r'group'] = this.group;
    return json;
  }

  /// Returns a new [FriendEntry] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FriendEntry? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "FriendEntry[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "FriendEntry[id]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "FriendEntry[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "FriendEntry[kind]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "FriendEntry[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "FriendEntry[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "FriendEntry[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "FriendEntry[description]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "FriendEntry[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "FriendEntry[category]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "FriendEntry[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "FriendEntry[amount]" has a null value in JSON.');
        assert(json.containsKey(r'paidByMe'), 'Required key "FriendEntry[paidByMe]" is missing from JSON.');
        assert(json[r'paidByMe'] != null, 'Required key "FriendEntry[paidByMe]" has a null value in JSON.');
        assert(json.containsKey(r'effect'), 'Required key "FriendEntry[effect]" is missing from JSON.');
        assert(json[r'effect'] != null, 'Required key "FriendEntry[effect]" has a null value in JSON.');
        assert(json.containsKey(r'group'), 'Required key "FriendEntry[group]" is missing from JSON.');
        assert(json[r'group'] != null, 'Required key "FriendEntry[group]" has a null value in JSON.');
        return true;
      }());

      return FriendEntry(
        id: mapValueOfType<String>(json, r'id')!,
        kind: SharedEntryKind.fromJson(json[r'kind'])!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        category: mapValueOfType<String>(json, r'category')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        paidByMe: mapValueOfType<bool>(json, r'paidByMe')!,
        effect: mapValueOfType<int>(json, r'effect')!,
        group: SharedGroup.fromJson(json[r'group'])!,
      );
    }
    return null;
  }

  static List<FriendEntry> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FriendEntry>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FriendEntry.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FriendEntry> mapFromJson(dynamic json) {
    final map = <String, FriendEntry>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FriendEntry.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FriendEntry-objects as value to a dart map
  static Map<String, List<FriendEntry>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FriendEntry>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FriendEntry.listFromJson(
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
    'kind',
    'date',
    'description',
    'category',
    'amount',
    'paidByMe',
    'effect',
    'group',
  };
}
