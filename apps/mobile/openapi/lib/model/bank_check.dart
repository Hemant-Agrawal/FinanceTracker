//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BankCheck {
  /// Returns a new [BankCheck] instance.
  BankCheck({
    this.findings = const [],
    this.savings = const [],
    required this.looked,
  });

  List<BankFinding> findings;

  List<SavingsCheck> savings;

  /// How many payments were looked at.
  int looked;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BankCheck &&
          _deepEquality.equals(other.findings, findings) &&
          _deepEquality.equals(other.savings, savings) &&
          other.looked == looked;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (findings.hashCode) + (savings.hashCode) + (looked.hashCode);

  @override
  String toString() => 'BankCheck[findings=$findings, savings=$savings, looked=$looked]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'findings'] = this.findings;

    json[r'savings'] = this.savings;

    json[r'looked'] = this.looked;
    return json;
  }

  /// Returns a new [BankCheck] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BankCheck? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'findings'), 'Required key "BankCheck[findings]" is missing from JSON.');
        assert(json[r'findings'] != null, 'Required key "BankCheck[findings]" has a null value in JSON.');
        assert(json.containsKey(r'savings'), 'Required key "BankCheck[savings]" is missing from JSON.');
        assert(json[r'savings'] != null, 'Required key "BankCheck[savings]" has a null value in JSON.');
        assert(json.containsKey(r'looked'), 'Required key "BankCheck[looked]" is missing from JSON.');
        assert(json[r'looked'] != null, 'Required key "BankCheck[looked]" has a null value in JSON.');
        return true;
      }());

      return BankCheck(
        findings: BankFinding.listFromJson(json[r'findings']),
        savings: SavingsCheck.listFromJson(json[r'savings']),
        looked: mapValueOfType<int>(json, r'looked')!,
      );
    }
    return null;
  }

  static List<BankCheck> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BankCheck>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BankCheck.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BankCheck> mapFromJson(dynamic json) {
    final map = <String, BankCheck>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BankCheck.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BankCheck-objects as value to a dart map
  static Map<String, List<BankCheck>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BankCheck>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BankCheck.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'findings',
    'savings',
    'looked',
  };
}
