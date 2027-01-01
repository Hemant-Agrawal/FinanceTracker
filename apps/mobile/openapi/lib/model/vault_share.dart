//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultShare {
  /// Returns a new [VaultShare] instance.
  VaultShare({
    required this.userId,
    required this.name,
    required this.expiresAt,
  });

  String userId;

  String name;

  /// Empty when it does not end by itself.
  String? expiresAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VaultShare && other.userId == userId && other.name == name && other.expiresAt == expiresAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (userId.hashCode) + (name.hashCode) + (expiresAt == null ? 0 : expiresAt!.hashCode);

  @override
  String toString() => 'VaultShare[userId=$userId, name=$name, expiresAt=$expiresAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'userId'] = this.userId;

    json[r'name'] = this.name;
    if (this.expiresAt != null) {
      json[r'expiresAt'] = this.expiresAt;
    } else {
      json[r'expiresAt'] = null;
    }
    return json;
  }

  /// Returns a new [VaultShare] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultShare? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'userId'), 'Required key "VaultShare[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "VaultShare[userId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "VaultShare[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "VaultShare[name]" has a null value in JSON.');
        assert(json.containsKey(r'expiresAt'), 'Required key "VaultShare[expiresAt]" is missing from JSON.');
        return true;
      }());

      return VaultShare(
        userId: mapValueOfType<String>(json, r'userId')!,
        name: mapValueOfType<String>(json, r'name')!,
        expiresAt: mapValueOfType<String>(json, r'expiresAt'),
      );
    }
    return null;
  }

  static List<VaultShare> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultShare>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultShare.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultShare> mapFromJson(dynamic json) {
    final map = <String, VaultShare>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultShare.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultShare-objects as value to a dart map
  static Map<String, List<VaultShare>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultShare>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultShare.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'userId',
    'name',
    'expiresAt',
  };
}
