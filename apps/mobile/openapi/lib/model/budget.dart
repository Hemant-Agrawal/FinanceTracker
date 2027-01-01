//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Budget {
  /// Returns a new [Budget] instance.
  Budget({
    required this.id,
    required this.spaceId,
    required this.spaceName,
    required this.isShared,
    required this.canEdit,
    required this.category,
    required this.amount,
    required this.spent,
    required this.carry,
    required this.carried,
  });

  String id;

  String spaceId;

  String spaceName;

  /// In a family, where it counts what everyone spends.
  bool isShared;

  bool canEdit;

  /// Empty for everything in the space.
  String? category;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// What is left over, or was spent too much, moves on to the next month.
  bool carry;

  /// Whole paise that came over from the months before. Negative when too much was spent.
  int carried;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Budget &&
          other.id == id &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.isShared == isShared &&
          other.canEdit == canEdit &&
          other.category == category &&
          other.amount == amount &&
          other.spent == spent &&
          other.carry == carry &&
          other.carried == carried;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (isShared.hashCode) +
      (canEdit.hashCode) +
      (category == null ? 0 : category!.hashCode) +
      (amount.hashCode) +
      (spent.hashCode) +
      (carry.hashCode) +
      (carried.hashCode);

  @override
  String toString() =>
      'Budget[id=$id, spaceId=$spaceId, spaceName=$spaceName, isShared=$isShared, canEdit=$canEdit, category=$category, amount=$amount, spent=$spent, carry=$carry, carried=$carried]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'isShared'] = this.isShared;

    json[r'canEdit'] = this.canEdit;
    if (this.category != null) {
      json[r'category'] = this.category;
    } else {
      json[r'category'] = null;
    }

    json[r'amount'] = this.amount;

    json[r'spent'] = this.spent;

    json[r'carry'] = this.carry;

    json[r'carried'] = this.carried;
    return json;
  }

  /// Returns a new [Budget] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Budget? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Budget[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Budget[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Budget[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Budget[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Budget[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Budget[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'isShared'), 'Required key "Budget[isShared]" is missing from JSON.');
        assert(json[r'isShared'] != null, 'Required key "Budget[isShared]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Budget[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Budget[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "Budget[category]" is missing from JSON.');
        assert(json.containsKey(r'amount'), 'Required key "Budget[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "Budget[amount]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "Budget[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "Budget[spent]" has a null value in JSON.');
        assert(json.containsKey(r'carry'), 'Required key "Budget[carry]" is missing from JSON.');
        assert(json[r'carry'] != null, 'Required key "Budget[carry]" has a null value in JSON.');
        assert(json.containsKey(r'carried'), 'Required key "Budget[carried]" is missing from JSON.');
        assert(json[r'carried'] != null, 'Required key "Budget[carried]" has a null value in JSON.');
        return true;
      }());

      return Budget(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        isShared: mapValueOfType<bool>(json, r'isShared')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        category: mapValueOfType<String>(json, r'category'),
        amount: mapValueOfType<int>(json, r'amount')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        carry: mapValueOfType<bool>(json, r'carry')!,
        carried: mapValueOfType<int>(json, r'carried')!,
      );
    }
    return null;
  }

  static List<Budget> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Budget>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Budget.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Budget> mapFromJson(dynamic json) {
    final map = <String, Budget>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Budget.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Budget-objects as value to a dart map
  static Map<String, List<Budget>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Budget>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Budget.listFromJson(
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
    'spaceId',
    'spaceName',
    'isShared',
    'canEdit',
    'category',
    'amount',
    'spent',
    'carry',
    'carried',
  };
}
