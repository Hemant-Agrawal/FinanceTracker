//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoanStep {
  /// Returns a new [LoanStep] instance.
  LoanStep({
    required this.date,
    required this.interest,
    required this.principal,
    required this.left,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Whole paise, so 12550 is ₹125.50.
  int interest;

  /// Whole paise, so 12550 is ₹125.50.
  int principal;

  /// Whole paise, so 12550 is ₹125.50.
  int left;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LoanStep &&
          other.date == date &&
          other.interest == interest &&
          other.principal == principal &&
          other.left == left;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (interest.hashCode) + (principal.hashCode) + (left.hashCode);

  @override
  String toString() => 'LoanStep[date=$date, interest=$interest, principal=$principal, left=$left]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'interest'] = this.interest;

    json[r'principal'] = this.principal;

    json[r'left'] = this.left;
    return json;
  }

  /// Returns a new [LoanStep] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LoanStep? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "LoanStep[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "LoanStep[date]" has a null value in JSON.');
        assert(json.containsKey(r'interest'), 'Required key "LoanStep[interest]" is missing from JSON.');
        assert(json[r'interest'] != null, 'Required key "LoanStep[interest]" has a null value in JSON.');
        assert(json.containsKey(r'principal'), 'Required key "LoanStep[principal]" is missing from JSON.');
        assert(json[r'principal'] != null, 'Required key "LoanStep[principal]" has a null value in JSON.');
        assert(json.containsKey(r'left'), 'Required key "LoanStep[left]" is missing from JSON.');
        assert(json[r'left'] != null, 'Required key "LoanStep[left]" has a null value in JSON.');
        return true;
      }());

      return LoanStep(
        date: mapValueOfType<String>(json, r'date')!,
        interest: mapValueOfType<int>(json, r'interest')!,
        principal: mapValueOfType<int>(json, r'principal')!,
        left: mapValueOfType<int>(json, r'left')!,
      );
    }
    return null;
  }

  static List<LoanStep> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LoanStep>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LoanStep.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LoanStep> mapFromJson(dynamic json) {
    final map = <String, LoanStep>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LoanStep.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LoanStep-objects as value to a dart map
  static Map<String, List<LoanStep>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LoanStep>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LoanStep.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'interest',
    'principal',
    'left',
  };
}
