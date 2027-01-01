//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverFieldsInput {
  /// Returns a new [HandoverFieldsInput] instance.
  HandoverFieldsInput({
    this.nominee,
    this.papers,
    this.contact,
    this.note,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? nominee;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? papers;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? contact;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverFieldsInput &&
          other.nominee == nominee &&
          other.papers == papers &&
          other.contact == contact &&
          other.note == note;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (nominee == null ? 0 : nominee!.hashCode) +
      (papers == null ? 0 : papers!.hashCode) +
      (contact == null ? 0 : contact!.hashCode) +
      (note == null ? 0 : note!.hashCode);

  @override
  String toString() => 'HandoverFieldsInput[nominee=$nominee, papers=$papers, contact=$contact, note=$note]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.nominee != null) {
      json[r'nominee'] = this.nominee;
    }
    if (this.papers != null) {
      json[r'papers'] = this.papers;
    }
    if (this.contact != null) {
      json[r'contact'] = this.contact;
    }
    if (this.note != null) {
      json[r'note'] = this.note;
    }
    return json;
  }

  /// Returns a new [HandoverFieldsInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverFieldsInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return HandoverFieldsInput(
        nominee: mapValueOfType<String>(json, r'nominee'),
        papers: mapValueOfType<String>(json, r'papers'),
        contact: mapValueOfType<String>(json, r'contact'),
        note: mapValueOfType<String>(json, r'note'),
      );
    }
    return null;
  }

  static List<HandoverFieldsInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverFieldsInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverFieldsInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverFieldsInput> mapFromJson(dynamic json) {
    final map = <String, HandoverFieldsInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverFieldsInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverFieldsInput-objects as value to a dart map
  static Map<String, List<HandoverFieldsInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverFieldsInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverFieldsInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
