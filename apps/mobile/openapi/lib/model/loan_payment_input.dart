//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoanPaymentInput {
  /// Returns a new [LoanPaymentInput] instance.
  LoanPaymentInput({
    required this.loanId,
    required this.kind,
  });

  String loanId;

  LoanPaymentKind? kind;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is LoanPaymentInput && other.loanId == loanId && other.kind == kind;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (loanId.hashCode) + (kind == null ? 0 : kind!.hashCode);

  @override
  String toString() => 'LoanPaymentInput[loanId=$loanId, kind=$kind]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'loanId'] = this.loanId;
    if (this.kind != null) {
      json[r'kind'] = this.kind;
    } else {
      json[r'kind'] = null;
    }
    return json;
  }

  /// Returns a new [LoanPaymentInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LoanPaymentInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'loanId'), 'Required key "LoanPaymentInput[loanId]" is missing from JSON.');
        assert(json[r'loanId'] != null, 'Required key "LoanPaymentInput[loanId]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "LoanPaymentInput[kind]" is missing from JSON.');
        return true;
      }());

      return LoanPaymentInput(
        loanId: mapValueOfType<String>(json, r'loanId')!,
        kind: LoanPaymentKind.fromJson(json[r'kind']),
      );
    }
    return null;
  }

  static List<LoanPaymentInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LoanPaymentInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LoanPaymentInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LoanPaymentInput> mapFromJson(dynamic json) {
    final map = <String, LoanPaymentInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LoanPaymentInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LoanPaymentInput-objects as value to a dart map
  static Map<String, List<LoanPaymentInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LoanPaymentInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LoanPaymentInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'loanId',
    'kind',
  };
}
