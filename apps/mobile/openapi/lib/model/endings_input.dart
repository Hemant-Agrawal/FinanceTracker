//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class EndingsInput {
  /// Returns a new [EndingsInput] instance.
  EndingsInput({
    this.endings = const [],
  });

  List<String> endings;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is EndingsInput && _deepEquality.equals(other.endings, endings);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (endings.hashCode);

  @override
  String toString() => 'EndingsInput[endings=$endings]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'endings'] = this.endings;
    return json;
  }

  /// Returns a new [EndingsInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static EndingsInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'endings'), 'Required key "EndingsInput[endings]" is missing from JSON.');
        assert(json[r'endings'] != null, 'Required key "EndingsInput[endings]" has a null value in JSON.');
        return true;
      }());

      return EndingsInput(
        endings: json[r'endings'] is Iterable
            ? (json[r'endings'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<EndingsInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <EndingsInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = EndingsInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, EndingsInput> mapFromJson(dynamic json) {
    final map = <String, EndingsInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = EndingsInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of EndingsInput-objects as value to a dart map
  static Map<String, List<EndingsInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<EndingsInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = EndingsInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'endings',
  };
}
