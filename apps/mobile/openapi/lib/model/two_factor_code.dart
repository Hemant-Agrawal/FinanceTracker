//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TwoFactorCode {
  /// Returns a new [TwoFactorCode] instance.
  TwoFactorCode({
    required this.code,
    this.trustDevice,
  });

  /// From the authenticator app, or one of the backup codes.
  String code;

  /// Asks this device for no code for 30 days.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  bool? trustDevice;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is TwoFactorCode && other.code == code && other.trustDevice == trustDevice;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (code.hashCode) + (trustDevice == null ? 0 : trustDevice!.hashCode);

  @override
  String toString() => 'TwoFactorCode[code=$code, trustDevice=$trustDevice]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'code'] = this.code;
    if (this.trustDevice != null) {
      json[r'trustDevice'] = this.trustDevice;
    } else {
      json[r'trustDevice'] = null;
    }
    return json;
  }

  /// Returns a new [TwoFactorCode] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TwoFactorCode? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'code'), 'Required key "TwoFactorCode[code]" is missing from JSON.');
        assert(json[r'code'] != null, 'Required key "TwoFactorCode[code]" has a null value in JSON.');
        return true;
      }());

      return TwoFactorCode(
        code: mapValueOfType<String>(json, r'code')!,
        trustDevice: mapValueOfType<bool>(json, r'trustDevice'),
      );
    }
    return null;
  }

  static List<TwoFactorCode> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TwoFactorCode>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TwoFactorCode.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TwoFactorCode> mapFromJson(dynamic json) {
    final map = <String, TwoFactorCode>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TwoFactorCode.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TwoFactorCode-objects as value to a dart map
  static Map<String, List<TwoFactorCode>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TwoFactorCode>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TwoFactorCode.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'code',
  };
}
