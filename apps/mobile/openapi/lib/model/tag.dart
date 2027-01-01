//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Tag {
  /// Returns a new [Tag] instance.
  Tag({
    required this.id,
    required this.spaceId,
    required this.name,
    required this.count,
  });

  String id;

  String spaceId;

  String name;

  /// Transactions that have it.
  int count;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Tag && other.id == id && other.spaceId == spaceId && other.name == name && other.count == count;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (spaceId.hashCode) + (name.hashCode) + (count.hashCode);

  @override
  String toString() => 'Tag[id=$id, spaceId=$spaceId, name=$name, count=$count]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceId'] = this.spaceId;

    json[r'name'] = this.name;

    json[r'count'] = this.count;
    return json;
  }

  /// Returns a new [Tag] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Tag? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Tag[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Tag[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Tag[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Tag[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Tag[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Tag[name]" has a null value in JSON.');
        assert(json.containsKey(r'count'), 'Required key "Tag[count]" is missing from JSON.');
        assert(json[r'count'] != null, 'Required key "Tag[count]" has a null value in JSON.');
        return true;
      }());

      return Tag(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        name: mapValueOfType<String>(json, r'name')!,
        count: mapValueOfType<int>(json, r'count')!,
      );
    }
    return null;
  }

  static List<Tag> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Tag>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Tag.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Tag> mapFromJson(dynamic json) {
    final map = <String, Tag>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Tag.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Tag-objects as value to a dart map
  static Map<String, List<Tag>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Tag>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Tag.listFromJson(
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
    'spaceId',
    'name',
    'count',
  };
}
