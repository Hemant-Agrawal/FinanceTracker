//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PasswordChange {
  /// Returns a new [PasswordChange] instance.
  PasswordChange({
    required this.currentPassword,
    required this.newPassword,
    required this.revokeOtherSessions,
  });

  String currentPassword;

  /// At least 10 characters.
  String newPassword;

  /// Logs out every other device.
  bool revokeOtherSessions;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PasswordChange &&
          other.currentPassword == currentPassword &&
          other.newPassword == newPassword &&
          other.revokeOtherSessions == revokeOtherSessions;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (currentPassword.hashCode) + (newPassword.hashCode) + (revokeOtherSessions.hashCode);

  @override
  String toString() =>
      'PasswordChange[currentPassword=$currentPassword, newPassword=$newPassword, revokeOtherSessions=$revokeOtherSessions]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'currentPassword'] = this.currentPassword;

    json[r'newPassword'] = this.newPassword;

    json[r'revokeOtherSessions'] = this.revokeOtherSessions;
    return json;
  }

  /// Returns a new [PasswordChange] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PasswordChange? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'currentPassword'),
            'Required key "PasswordChange[currentPassword]" is missing from JSON.');
        assert(json[r'currentPassword'] != null,
            'Required key "PasswordChange[currentPassword]" has a null value in JSON.');
        assert(json.containsKey(r'newPassword'), 'Required key "PasswordChange[newPassword]" is missing from JSON.');
        assert(json[r'newPassword'] != null, 'Required key "PasswordChange[newPassword]" has a null value in JSON.');
        assert(json.containsKey(r'revokeOtherSessions'),
            'Required key "PasswordChange[revokeOtherSessions]" is missing from JSON.');
        assert(json[r'revokeOtherSessions'] != null,
            'Required key "PasswordChange[revokeOtherSessions]" has a null value in JSON.');
        return true;
      }());

      return PasswordChange(
        currentPassword: mapValueOfType<String>(json, r'currentPassword')!,
        newPassword: mapValueOfType<String>(json, r'newPassword')!,
        revokeOtherSessions: mapValueOfType<bool>(json, r'revokeOtherSessions')!,
      );
    }
    return null;
  }

  static List<PasswordChange> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PasswordChange>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PasswordChange.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PasswordChange> mapFromJson(dynamic json) {
    final map = <String, PasswordChange>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PasswordChange.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PasswordChange-objects as value to a dart map
  static Map<String, List<PasswordChange>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PasswordChange>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PasswordChange.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'currentPassword',
    'newPassword',
    'revokeOtherSessions',
  };
}
