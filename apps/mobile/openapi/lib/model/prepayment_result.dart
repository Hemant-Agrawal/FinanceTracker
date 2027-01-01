//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PrepaymentResult {
  /// Returns a new [PrepaymentResult] instance.
  PrepaymentResult({
    required this.now,
    required this.then,
    required this.emi,
    required this.fee,
    required this.saved,
    required this.monthsSaved,
  });

  LoanPlan now;

  LoanPlan then;

  /// Whole paise, so 12550 is ₹125.50.
  int emi;

  /// Whole paise, so 12550 is ₹125.50.
  int fee;

  /// Interest saved, less the fee.
  int saved;

  int monthsSaved;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PrepaymentResult &&
          other.now == now &&
          other.then == then &&
          other.emi == emi &&
          other.fee == fee &&
          other.saved == saved &&
          other.monthsSaved == monthsSaved;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (now.hashCode) + (then.hashCode) + (emi.hashCode) + (fee.hashCode) + (saved.hashCode) + (monthsSaved.hashCode);

  @override
  String toString() =>
      'PrepaymentResult[now=$now, then=$then, emi=$emi, fee=$fee, saved=$saved, monthsSaved=$monthsSaved]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'now'] = this.now;

    json[r'then'] = this.then;

    json[r'emi'] = this.emi;

    json[r'fee'] = this.fee;

    json[r'saved'] = this.saved;

    json[r'monthsSaved'] = this.monthsSaved;
    return json;
  }

  /// Returns a new [PrepaymentResult] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PrepaymentResult? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'now'), 'Required key "PrepaymentResult[now]" is missing from JSON.');
        assert(json[r'now'] != null, 'Required key "PrepaymentResult[now]" has a null value in JSON.');
        assert(json.containsKey(r'then'), 'Required key "PrepaymentResult[then]" is missing from JSON.');
        assert(json[r'then'] != null, 'Required key "PrepaymentResult[then]" has a null value in JSON.');
        assert(json.containsKey(r'emi'), 'Required key "PrepaymentResult[emi]" is missing from JSON.');
        assert(json[r'emi'] != null, 'Required key "PrepaymentResult[emi]" has a null value in JSON.');
        assert(json.containsKey(r'fee'), 'Required key "PrepaymentResult[fee]" is missing from JSON.');
        assert(json[r'fee'] != null, 'Required key "PrepaymentResult[fee]" has a null value in JSON.');
        assert(json.containsKey(r'saved'), 'Required key "PrepaymentResult[saved]" is missing from JSON.');
        assert(json[r'saved'] != null, 'Required key "PrepaymentResult[saved]" has a null value in JSON.');
        assert(json.containsKey(r'monthsSaved'), 'Required key "PrepaymentResult[monthsSaved]" is missing from JSON.');
        assert(json[r'monthsSaved'] != null, 'Required key "PrepaymentResult[monthsSaved]" has a null value in JSON.');
        return true;
      }());

      return PrepaymentResult(
        now: LoanPlan.fromJson(json[r'now'])!,
        then: LoanPlan.fromJson(json[r'then'])!,
        emi: mapValueOfType<int>(json, r'emi')!,
        fee: mapValueOfType<int>(json, r'fee')!,
        saved: mapValueOfType<int>(json, r'saved')!,
        monthsSaved: mapValueOfType<int>(json, r'monthsSaved')!,
      );
    }
    return null;
  }

  static List<PrepaymentResult> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PrepaymentResult>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PrepaymentResult.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PrepaymentResult> mapFromJson(dynamic json) {
    final map = <String, PrepaymentResult>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PrepaymentResult.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PrepaymentResult-objects as value to a dart map
  static Map<String, List<PrepaymentResult>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PrepaymentResult>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PrepaymentResult.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'now',
    'then',
    'emi',
    'fee',
    'saved',
    'monthsSaved',
  };
}
