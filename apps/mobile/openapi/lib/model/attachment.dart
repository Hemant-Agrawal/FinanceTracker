//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Attachment {
  /// Returns a new [Attachment] instance.
  Attachment({
    required this.id,
    required this.name,
    required this.type,
    required this.size,
    required this.createdAt,
  });

  String id;

  String name;

  String type;

  /// In bytes.
  int size;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Attachment &&
          other.id == id &&
          other.name == name &&
          other.type == type &&
          other.size == size &&
          other.createdAt == createdAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (type.hashCode) + (size.hashCode) + (createdAt.hashCode);

  @override
  String toString() => 'Attachment[id=$id, name=$name, type=$type, size=$size, createdAt=$createdAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'type'] = this.type;

    json[r'size'] = this.size;

    json[r'createdAt'] = this.createdAt;
    return json;
  }

  /// Returns a new [Attachment] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Attachment? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Attachment[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Attachment[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Attachment[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Attachment[name]" has a null value in JSON.');
        assert(json.containsKey(r'type'), 'Required key "Attachment[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "Attachment[type]" has a null value in JSON.');
        assert(json.containsKey(r'size'), 'Required key "Attachment[size]" is missing from JSON.');
        assert(json[r'size'] != null, 'Required key "Attachment[size]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "Attachment[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "Attachment[createdAt]" has a null value in JSON.');
        return true;
      }());

      return Attachment(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        type: mapValueOfType<String>(json, r'type')!,
        size: mapValueOfType<int>(json, r'size')!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
      );
    }
    return null;
  }

  static List<Attachment> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Attachment>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Attachment.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Attachment> mapFromJson(dynamic json) {
    final map = <String, Attachment>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Attachment.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Attachment-objects as value to a dart map
  static Map<String, List<Attachment>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Attachment>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Attachment.listFromJson(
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
    'name',
    'type',
    'size',
    'createdAt',
  };
}
