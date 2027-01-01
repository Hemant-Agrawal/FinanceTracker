//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class MessageKey {
  /// Returns a new [MessageKey] instance.
  MessageKey({
    required this.id,
    required this.name,
    required this.createdAt,
    required this.lastUsedAt,
  });

  String id;

  String name;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  /// A moment, as an ISO date and time in UTC.
  String? lastUsedAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MessageKey &&
          other.id == id &&
          other.name == name &&
          other.createdAt == createdAt &&
          other.lastUsedAt == lastUsedAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (createdAt.hashCode) + (lastUsedAt == null ? 0 : lastUsedAt!.hashCode);

  @override
  String toString() => 'MessageKey[id=$id, name=$name, createdAt=$createdAt, lastUsedAt=$lastUsedAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'createdAt'] = this.createdAt;
    if (this.lastUsedAt != null) {
      json[r'lastUsedAt'] = this.lastUsedAt;
    } else {
      json[r'lastUsedAt'] = null;
    }
    return json;
  }

  /// Returns a new [MessageKey] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MessageKey? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "MessageKey[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "MessageKey[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "MessageKey[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "MessageKey[name]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "MessageKey[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "MessageKey[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'lastUsedAt'), 'Required key "MessageKey[lastUsedAt]" is missing from JSON.');
        return true;
      }());

      return MessageKey(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        lastUsedAt: mapValueOfType<String>(json, r'lastUsedAt'),
      );
    }
    return null;
  }

  static List<MessageKey> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MessageKey>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MessageKey.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MessageKey> mapFromJson(dynamic json) {
    final map = <String, MessageKey>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MessageKey.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MessageKey-objects as value to a dart map
  static Map<String, List<MessageKey>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MessageKey>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MessageKey.listFromJson(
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
    'createdAt',
    'lastUsedAt',
  };
}
