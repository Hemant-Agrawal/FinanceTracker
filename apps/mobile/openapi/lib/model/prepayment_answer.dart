//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PrepaymentAnswer {
  /// Returns a new [PrepaymentAnswer] instance.
  PrepaymentAnswer({
    required this.result,
    this.later = const [],
  });

  PrepaymentResult result;

  /// The same payment made now or later, to see what waiting costs.
  List<LaterPrepayment> later;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PrepaymentAnswer && other.result == result && _deepEquality.equals(other.later, later);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (result.hashCode) + (later.hashCode);

  @override
  String toString() => 'PrepaymentAnswer[result=$result, later=$later]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'result'] = this.result;

    json[r'later'] = this.later;
    return json;
  }

  /// Returns a new [PrepaymentAnswer] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PrepaymentAnswer? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'result'), 'Required key "PrepaymentAnswer[result]" is missing from JSON.');
        assert(json[r'result'] != null, 'Required key "PrepaymentAnswer[result]" has a null value in JSON.');
        assert(json.containsKey(r'later'), 'Required key "PrepaymentAnswer[later]" is missing from JSON.');
        assert(json[r'later'] != null, 'Required key "PrepaymentAnswer[later]" has a null value in JSON.');
        return true;
      }());

      return PrepaymentAnswer(
        result: PrepaymentResult.fromJson(json[r'result'])!,
        later: LaterPrepayment.listFromJson(json[r'later']),
      );
    }
    return null;
  }

  static List<PrepaymentAnswer> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PrepaymentAnswer>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PrepaymentAnswer.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PrepaymentAnswer> mapFromJson(dynamic json) {
    final map = <String, PrepaymentAnswer>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PrepaymentAnswer.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PrepaymentAnswer-objects as value to a dart map
  static Map<String, List<PrepaymentAnswer>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PrepaymentAnswer>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PrepaymentAnswer.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'result',
    'later',
  };
}
