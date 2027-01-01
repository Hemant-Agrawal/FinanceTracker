//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReadInput {
  /// Returns a new [ReadInput] instance.
  ReadInput({
    required this.read,
  });

  bool read;

  @override
  bool operator ==(Object other) => identical(this, other) || other is ReadInput && other.read == read;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (read.hashCode);

  @override
  String toString() => 'ReadInput[read=$read]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'read'] = this.read;
    return json;
  }

  /// Returns a new [ReadInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReadInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'read'), 'Required key "ReadInput[read]" is missing from JSON.');
        assert(json[r'read'] != null, 'Required key "ReadInput[read]" has a null value in JSON.');
        return true;
      }());

      return ReadInput(
        read: mapValueOfType<bool>(json, r'read')!,
      );
    }
    return null;
  }

  static List<ReadInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReadInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReadInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReadInput> mapFromJson(dynamic json) {
    final map = <String, ReadInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReadInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReadInput-objects as value to a dart map
  static Map<String, List<ReadInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReadInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReadInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'read',
  };
}
