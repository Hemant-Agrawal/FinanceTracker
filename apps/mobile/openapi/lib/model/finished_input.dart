//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FinishedInput {
  /// Returns a new [FinishedInput] instance.
  FinishedInput({
    required this.finished,
  });

  bool finished;

  @override
  bool operator ==(Object other) => identical(this, other) || other is FinishedInput && other.finished == finished;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (finished.hashCode);

  @override
  String toString() => 'FinishedInput[finished=$finished]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'finished'] = this.finished;
    return json;
  }

  /// Returns a new [FinishedInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FinishedInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'finished'), 'Required key "FinishedInput[finished]" is missing from JSON.');
        assert(json[r'finished'] != null, 'Required key "FinishedInput[finished]" has a null value in JSON.');
        return true;
      }());

      return FinishedInput(
        finished: mapValueOfType<bool>(json, r'finished')!,
      );
    }
    return null;
  }

  static List<FinishedInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FinishedInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FinishedInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FinishedInput> mapFromJson(dynamic json) {
    final map = <String, FinishedInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FinishedInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FinishedInput-objects as value to a dart map
  static Map<String, List<FinishedInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FinishedInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FinishedInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'finished',
  };
}
