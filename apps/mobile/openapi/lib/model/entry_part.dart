//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class EntryPart {
  /// Returns a new [EntryPart] instance.
  EntryPart({
    required this.category,
    required this.amount,
  });

  String category;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is EntryPart && other.category == category && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (category.hashCode) + (amount.hashCode);

  @override
  String toString() => 'EntryPart[category=$category, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'category'] = this.category;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [EntryPart] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static EntryPart? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'category'), 'Required key "EntryPart[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "EntryPart[category]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "EntryPart[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "EntryPart[amount]" has a null value in JSON.');
        return true;
      }());

      return EntryPart(
        category: mapValueOfType<String>(json, r'category')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<EntryPart> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <EntryPart>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = EntryPart.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, EntryPart> mapFromJson(dynamic json) {
    final map = <String, EntryPart>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = EntryPart.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of EntryPart-objects as value to a dart map
  static Map<String, List<EntryPart>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<EntryPart>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = EntryPart.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'category',
    'amount',
  };
}
