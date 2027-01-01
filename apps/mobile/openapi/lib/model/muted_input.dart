//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class MutedInput {
  /// Returns a new [MutedInput] instance.
  MutedInput({
    this.muted = const [],
  });

  List<NotificationCategory> muted;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is MutedInput && _deepEquality.equals(other.muted, muted);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (muted.hashCode);

  @override
  String toString() => 'MutedInput[muted=$muted]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'muted'] = this.muted;
    return json;
  }

  /// Returns a new [MutedInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MutedInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'muted'), 'Required key "MutedInput[muted]" is missing from JSON.');
        assert(json[r'muted'] != null, 'Required key "MutedInput[muted]" has a null value in JSON.');
        return true;
      }());

      return MutedInput(
        muted: NotificationCategory.listFromJson(json[r'muted']),
      );
    }
    return null;
  }

  static List<MutedInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MutedInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MutedInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MutedInput> mapFromJson(dynamic json) {
    final map = <String, MutedInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MutedInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MutedInput-objects as value to a dart map
  static Map<String, List<MutedInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MutedInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MutedInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'muted',
  };
}
