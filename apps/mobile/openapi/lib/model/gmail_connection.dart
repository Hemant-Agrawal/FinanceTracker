//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class GmailConnection {
  /// Returns a new [GmailConnection] instance.
  GmailConnection({
    required this.email,
    required this.lastSyncAt,
    required this.problem,
  });

  /// Empty until Google agreed.
  String? email;

  /// A moment, as an ISO date and time in UTC.
  String? lastSyncAt;

  /// ended: Google wants a new yes. unreachable: tried again by itself.
  GmailProblem? problem;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is GmailConnection && other.email == email && other.lastSyncAt == lastSyncAt && other.problem == problem;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (email == null ? 0 : email!.hashCode) +
      (lastSyncAt == null ? 0 : lastSyncAt!.hashCode) +
      (problem == null ? 0 : problem!.hashCode);

  @override
  String toString() => 'GmailConnection[email=$email, lastSyncAt=$lastSyncAt, problem=$problem]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.email != null) {
      json[r'email'] = this.email;
    } else {
      json[r'email'] = null;
    }
    if (this.lastSyncAt != null) {
      json[r'lastSyncAt'] = this.lastSyncAt;
    } else {
      json[r'lastSyncAt'] = null;
    }
    if (this.problem != null) {
      json[r'problem'] = this.problem;
    } else {
      json[r'problem'] = null;
    }
    return json;
  }

  /// Returns a new [GmailConnection] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GmailConnection? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'email'), 'Required key "GmailConnection[email]" is missing from JSON.');
        assert(json.containsKey(r'lastSyncAt'), 'Required key "GmailConnection[lastSyncAt]" is missing from JSON.');
        assert(json.containsKey(r'problem'), 'Required key "GmailConnection[problem]" is missing from JSON.');
        return true;
      }());

      return GmailConnection(
        email: mapValueOfType<String>(json, r'email'),
        lastSyncAt: mapValueOfType<String>(json, r'lastSyncAt'),
        problem: GmailProblem.fromJson(json[r'problem']),
      );
    }
    return null;
  }

  static List<GmailConnection> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GmailConnection>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GmailConnection.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GmailConnection> mapFromJson(dynamic json) {
    final map = <String, GmailConnection>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GmailConnection.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GmailConnection-objects as value to a dart map
  static Map<String, List<GmailConnection>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GmailConnection>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GmailConnection.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'email',
    'lastSyncAt',
    'problem',
  };
}
