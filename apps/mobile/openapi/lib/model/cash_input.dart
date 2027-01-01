//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CashInput {
  /// Returns a new [CashInput] instance.
  CashInput({
    required this.balance,
  });

  /// Minimum value: -1000000000000
  /// Maximum value: 1000000000000
  int balance;

  @override
  bool operator ==(Object other) => identical(this, other) || other is CashInput && other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (balance.hashCode);

  @override
  String toString() => 'CashInput[balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'balance'] = this.balance;
    return json;
  }

  /// Returns a new [CashInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CashInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'balance'), 'Required key "CashInput[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "CashInput[balance]" has a null value in JSON.');
        return true;
      }());

      return CashInput(
        balance: mapValueOfType<int>(json, r'balance')!,
      );
    }
    return null;
  }

  static List<CashInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CashInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CashInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CashInput> mapFromJson(dynamic json) {
    final map = <String, CashInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CashInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CashInput-objects as value to a dart map
  static Map<String, List<CashInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CashInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CashInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'balance',
  };
}
