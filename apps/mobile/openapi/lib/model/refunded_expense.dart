//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RefundedExpense {
  /// Returns a new [RefundedExpense] instance.
  RefundedExpense({
    required this.id,
    required this.description,
    required this.date,
    required this.amount,
  });

  String id;

  String description;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RefundedExpense &&
          other.id == id &&
          other.description == description &&
          other.date == date &&
          other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (description.hashCode) + (date.hashCode) + (amount.hashCode);

  @override
  String toString() => 'RefundedExpense[id=$id, description=$description, date=$date, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'description'] = this.description;

    json[r'date'] = this.date;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [RefundedExpense] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RefundedExpense? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "RefundedExpense[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "RefundedExpense[id]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "RefundedExpense[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "RefundedExpense[description]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "RefundedExpense[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "RefundedExpense[date]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "RefundedExpense[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "RefundedExpense[amount]" has a null value in JSON.');
        return true;
      }());

      return RefundedExpense(
        id: mapValueOfType<String>(json, r'id')!,
        description: mapValueOfType<String>(json, r'description')!,
        date: mapValueOfType<String>(json, r'date')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<RefundedExpense> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RefundedExpense>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RefundedExpense.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RefundedExpense> mapFromJson(dynamic json) {
    final map = <String, RefundedExpense>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RefundedExpense.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RefundedExpense-objects as value to a dart map
  static Map<String, List<RefundedExpense>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RefundedExpense>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RefundedExpense.listFromJson(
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
    'description',
    'date',
    'amount',
  };
}
