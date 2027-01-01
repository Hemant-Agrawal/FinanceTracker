//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultShareInput {
  /// Returns a new [VaultShareInput] instance.
  VaultShareInput({
    required this.userId,
    required this.expiresAt,
  });

  String userId;

  /// A moment, as an ISO date and time in UTC.
  String? expiresAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is VaultShareInput && other.userId == userId && other.expiresAt == expiresAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (userId.hashCode) + (expiresAt == null ? 0 : expiresAt!.hashCode);

  @override
  String toString() => 'VaultShareInput[userId=$userId, expiresAt=$expiresAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'userId'] = this.userId;
    if (this.expiresAt != null) {
      json[r'expiresAt'] = this.expiresAt;
    } else {
      json[r'expiresAt'] = null;
    }
    return json;
  }

  /// Returns a new [VaultShareInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultShareInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'userId'), 'Required key "VaultShareInput[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "VaultShareInput[userId]" has a null value in JSON.');
        assert(json.containsKey(r'expiresAt'), 'Required key "VaultShareInput[expiresAt]" is missing from JSON.');
        return true;
      }());

      return VaultShareInput(
        userId: mapValueOfType<String>(json, r'userId')!,
        expiresAt: mapValueOfType<String>(json, r'expiresAt'),
      );
    }
    return null;
  }

  static List<VaultShareInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultShareInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultShareInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultShareInput> mapFromJson(dynamic json) {
    final map = <String, VaultShareInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultShareInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultShareInput-objects as value to a dart map
  static Map<String, List<VaultShareInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultShareInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultShareInput.listFromJson(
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
    'expiresAt',
  };
}
