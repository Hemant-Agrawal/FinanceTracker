//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewSpaceInput {
  /// Returns a new [NewSpaceInput] instance.
  NewSpaceInput({
    required this.name,
    this.members = const [],
  });

  String name;

  List<NewMemberInput> members;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewSpaceInput && other.name == name && _deepEquality.equals(other.members, members);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (members.hashCode);

  @override
  String toString() => 'NewSpaceInput[name=$name, members=$members]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    if (this.members.isNotEmpty) json[r'members'] = this.members;
    return json;
  }

  /// Returns a new [NewSpaceInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewSpaceInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "NewSpaceInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "NewSpaceInput[name]" has a null value in JSON.');
        return true;
      }());

      return NewSpaceInput(
        name: mapValueOfType<String>(json, r'name')!,
        members: NewMemberInput.listFromJson(json[r'members']),
      );
    }
    return null;
  }

  static List<NewSpaceInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewSpaceInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewSpaceInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewSpaceInput> mapFromJson(dynamic json) {
    final map = <String, NewSpaceInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewSpaceInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewSpaceInput-objects as value to a dart map
  static Map<String, List<NewSpaceInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewSpaceInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewSpaceInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
  };
}
