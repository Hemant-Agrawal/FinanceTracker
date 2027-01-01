//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverNoteInput {
  /// Returns a new [HandoverNoteInput] instance.
  HandoverNoteInput({
    required this.id,
    required this.accountId,
    required this.title,
    required this.fields,
  });

  String? id;

  String? accountId;

  String title;

  HandoverFieldsInput fields;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverNoteInput &&
          other.id == id &&
          other.accountId == accountId &&
          other.title == title &&
          other.fields == fields;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id == null ? 0 : id!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (title.hashCode) +
      (fields.hashCode);

  @override
  String toString() => 'HandoverNoteInput[id=$id, accountId=$accountId, title=$title, fields=$fields]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.id != null) {
      json[r'id'] = this.id;
    } else {
      json[r'id'] = null;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }

    json[r'title'] = this.title;

    json[r'fields'] = this.fields;
    return json;
  }

  /// Returns a new [HandoverNoteInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverNoteInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "HandoverNoteInput[id]" is missing from JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "HandoverNoteInput[accountId]" is missing from JSON.');
        assert(json.containsKey(r'title'), 'Required key "HandoverNoteInput[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "HandoverNoteInput[title]" has a null value in JSON.');
        assert(json.containsKey(r'fields'), 'Required key "HandoverNoteInput[fields]" is missing from JSON.');
        assert(json[r'fields'] != null, 'Required key "HandoverNoteInput[fields]" has a null value in JSON.');
        return true;
      }());

      return HandoverNoteInput(
        id: mapValueOfType<String>(json, r'id'),
        accountId: mapValueOfType<String>(json, r'accountId'),
        title: mapValueOfType<String>(json, r'title')!,
        fields: HandoverFieldsInput.fromJson(json[r'fields'])!,
      );
    }
    return null;
  }

  static List<HandoverNoteInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverNoteInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverNoteInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverNoteInput> mapFromJson(dynamic json) {
    final map = <String, HandoverNoteInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverNoteInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverNoteInput-objects as value to a dart map
  static Map<String, List<HandoverNoteInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverNoteInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverNoteInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'accountId',
    'title',
    'fields',
  };
}
