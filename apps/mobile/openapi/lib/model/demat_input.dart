//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DematInput {
  /// Returns a new [DematInput] instance.
  DematInput({
    required this.accountId,
    this.rows = const [],
    required this.ending,
  });

  String accountId;

  List<String> rows;

  String ending;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DematInput &&
          other.accountId == accountId &&
          _deepEquality.equals(other.rows, rows) &&
          other.ending == ending;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) + (rows.hashCode) + (ending.hashCode);

  @override
  String toString() => 'DematInput[accountId=$accountId, rows=$rows, ending=$ending]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'rows'] = this.rows;

    json[r'ending'] = this.ending;
    return json;
  }

  /// Returns a new [DematInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DematInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "DematInput[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "DematInput[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'rows'), 'Required key "DematInput[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "DematInput[rows]" has a null value in JSON.');
        assert(json.containsKey(r'ending'), 'Required key "DematInput[ending]" is missing from JSON.');
        assert(json[r'ending'] != null, 'Required key "DematInput[ending]" has a null value in JSON.');
        return true;
      }());

      return DematInput(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        rows: json[r'rows'] is Iterable ? (json[r'rows'] as Iterable).cast<String>().toList(growable: false) : const [],
        ending: mapValueOfType<String>(json, r'ending')!,
      );
    }
    return null;
  }

  static List<DematInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DematInput> mapFromJson(dynamic json) {
    final map = <String, DematInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DematInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DematInput-objects as value to a dart map
  static Map<String, List<DematInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DematInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DematInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'accountId',
    'rows',
    'ending',
  };
}
