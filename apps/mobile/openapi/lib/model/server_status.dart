//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ServerStatus {
  /// Returns a new [ServerStatus] instance.
  ServerStatus({
    required this.needsSetup,
    required this.emailReady,
  });

  /// Nobody has a login yet. The first one is created in the browser.
  bool needsSetup;

  /// The server can send email, such as a link for someone who forgot their password.
  bool emailReady;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ServerStatus && other.needsSetup == needsSetup && other.emailReady == emailReady;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (needsSetup.hashCode) + (emailReady.hashCode);

  @override
  String toString() => 'ServerStatus[needsSetup=$needsSetup, emailReady=$emailReady]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'needsSetup'] = this.needsSetup;

    json[r'emailReady'] = this.emailReady;
    return json;
  }

  /// Returns a new [ServerStatus] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ServerStatus? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'needsSetup'), 'Required key "ServerStatus[needsSetup]" is missing from JSON.');
        assert(json[r'needsSetup'] != null, 'Required key "ServerStatus[needsSetup]" has a null value in JSON.');
        assert(json.containsKey(r'emailReady'), 'Required key "ServerStatus[emailReady]" is missing from JSON.');
        assert(json[r'emailReady'] != null, 'Required key "ServerStatus[emailReady]" has a null value in JSON.');
        return true;
      }());

      return ServerStatus(
        needsSetup: mapValueOfType<bool>(json, r'needsSetup')!,
        emailReady: mapValueOfType<bool>(json, r'emailReady')!,
      );
    }
    return null;
  }

  static List<ServerStatus> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ServerStatus>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ServerStatus.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ServerStatus> mapFromJson(dynamic json) {
    final map = <String, ServerStatus>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ServerStatus.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ServerStatus-objects as value to a dart map
  static Map<String, List<ServerStatus>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ServerStatus>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ServerStatus.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'needsSetup',
    'emailReady',
  };
}
