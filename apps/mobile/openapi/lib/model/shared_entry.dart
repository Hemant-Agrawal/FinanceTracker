//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SharedEntry {
  /// Returns a new [SharedEntry] instance.
  SharedEntry({
    required this.id,
    required this.kind,
    required this.date,
    required this.description,
    required this.category,
    required this.amount,
    required this.paidById,
    this.shares = const [],
    required this.addedBy,
    required this.money,
  });

  String id;

  SharedEntryKind kind;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  String category;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  String paidById;

  List<SharedEntryShare> shares;

  String addedBy;

  /// Whether it is said which own account the money left or reached. `none` when no own money moved.
  OwnMoneyState money;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SharedEntry &&
          other.id == id &&
          other.kind == kind &&
          other.date == date &&
          other.description == description &&
          other.category == category &&
          other.amount == amount &&
          other.paidById == paidById &&
          _deepEquality.equals(other.shares, shares) &&
          other.addedBy == addedBy &&
          other.money == money;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (kind.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (category.hashCode) +
      (amount.hashCode) +
      (paidById.hashCode) +
      (shares.hashCode) +
      (addedBy.hashCode) +
      (money.hashCode);

  @override
  String toString() =>
      'SharedEntry[id=$id, kind=$kind, date=$date, description=$description, category=$category, amount=$amount, paidById=$paidById, shares=$shares, addedBy=$addedBy, money=$money]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'kind'] = this.kind;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'category'] = this.category;

    json[r'amount'] = this.amount;

    json[r'paidById'] = this.paidById;

    json[r'shares'] = this.shares;

    json[r'addedBy'] = this.addedBy;

    json[r'money'] = this.money;
    return json;
  }

  /// Returns a new [SharedEntry] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SharedEntry? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "SharedEntry[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "SharedEntry[id]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "SharedEntry[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "SharedEntry[kind]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "SharedEntry[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "SharedEntry[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "SharedEntry[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "SharedEntry[description]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "SharedEntry[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "SharedEntry[category]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "SharedEntry[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "SharedEntry[amount]" has a null value in JSON.');
        assert(json.containsKey(r'paidById'), 'Required key "SharedEntry[paidById]" is missing from JSON.');
        assert(json[r'paidById'] != null, 'Required key "SharedEntry[paidById]" has a null value in JSON.');
        assert(json.containsKey(r'shares'), 'Required key "SharedEntry[shares]" is missing from JSON.');
        assert(json[r'shares'] != null, 'Required key "SharedEntry[shares]" has a null value in JSON.');
        assert(json.containsKey(r'addedBy'), 'Required key "SharedEntry[addedBy]" is missing from JSON.');
        assert(json[r'addedBy'] != null, 'Required key "SharedEntry[addedBy]" has a null value in JSON.');
        assert(json.containsKey(r'money'), 'Required key "SharedEntry[money]" is missing from JSON.');
        assert(json[r'money'] != null, 'Required key "SharedEntry[money]" has a null value in JSON.');
        return true;
      }());

      return SharedEntry(
        id: mapValueOfType<String>(json, r'id')!,
        kind: SharedEntryKind.fromJson(json[r'kind'])!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        category: mapValueOfType<String>(json, r'category')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        paidById: mapValueOfType<String>(json, r'paidById')!,
        shares: SharedEntryShare.listFromJson(json[r'shares']),
        addedBy: mapValueOfType<String>(json, r'addedBy')!,
        money: OwnMoneyState.fromJson(json[r'money'])!,
      );
    }
    return null;
  }

  static List<SharedEntry> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SharedEntry>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SharedEntry.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SharedEntry> mapFromJson(dynamic json) {
    final map = <String, SharedEntry>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SharedEntry.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SharedEntry-objects as value to a dart map
  static Map<String, List<SharedEntry>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SharedEntry>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SharedEntry.listFromJson(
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
    'paidById',
    'shares',
    'addedBy',
    'money',
  };
}
