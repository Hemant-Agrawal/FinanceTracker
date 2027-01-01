//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewMessageKey {
  /// Returns a new [NewMessageKey] instance.
  NewMessageKey({
    required this.id,
    required this.token,
    required this.url,
  });

  String id;

  /// Shown once.
  String token;

  /// Where the phone sends messages to.
  String url;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is NewMessageKey && other.id == id && other.token == token && other.url == url;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (token.hashCode) + (url.hashCode);

  @override
  String toString() => 'NewMessageKey[id=$id, token=$token, url=$url]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'token'] = this.token;

    json[r'url'] = this.url;
    return json;
  }

  /// Returns a new [NewMessageKey] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewMessageKey? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "NewMessageKey[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "NewMessageKey[id]" has a null value in JSON.');
        assert(json.containsKey(r'token'), 'Required key "NewMessageKey[token]" is missing from JSON.');
        assert(json[r'token'] != null, 'Required key "NewMessageKey[token]" has a null value in JSON.');
        assert(json.containsKey(r'url'), 'Required key "NewMessageKey[url]" is missing from JSON.');
        assert(json[r'url'] != null, 'Required key "NewMessageKey[url]" has a null value in JSON.');
        return true;
      }());

      return NewMessageKey(
        id: mapValueOfType<String>(json, r'id')!,
        token: mapValueOfType<String>(json, r'token')!,
        url: mapValueOfType<String>(json, r'url')!,
      );
    }
    return null;
  }

  static List<NewMessageKey> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewMessageKey>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewMessageKey.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewMessageKey> mapFromJson(dynamic json) {
    final map = <String, NewMessageKey>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewMessageKey.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewMessageKey-objects as value to a dart map
  static Map<String, List<NewMessageKey>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewMessageKey>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewMessageKey.listFromJson(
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
    'token',
    'url',
  };
}
