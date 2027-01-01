//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Debt {
  /// Returns a new [Debt] instance.
  Debt({
    required this.from,
    required this.to,
    required this.amount,
  });

  String from;

  String to;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is Debt && other.from == from && other.to == to && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) + (to.hashCode) + (amount.hashCode);

  @override
  String toString() => 'Debt[from=$from, to=$to, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [Debt] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Debt? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "Debt[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "Debt[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "Debt[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "Debt[to]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "Debt[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "Debt[amount]" has a null value in JSON.');
        return true;
      }());

      return Debt(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<Debt> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Debt>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Debt.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Debt> mapFromJson(dynamic json) {
    final map = <String, Debt>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Debt.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Debt-objects as value to a dart map
  static Map<String, List<Debt>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Debt>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Debt.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'amount',
  };
}
