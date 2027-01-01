//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Gmail {
  /// Returns a new [Gmail] instance.
  Gmail({
    required this.connection,
  });

  GmailConnection? connection;

  @override
  bool operator ==(Object other) => identical(this, other) || other is Gmail && other.connection == connection;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (connection == null ? 0 : connection!.hashCode);

  @override
  String toString() => 'Gmail[connection=$connection]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.connection != null) {
      json[r'connection'] = this.connection;
    } else {
      json[r'connection'] = null;
    }
    return json;
  }

  /// Returns a new [Gmail] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Gmail? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'connection'), 'Required key "Gmail[connection]" is missing from JSON.');
        return true;
      }());

      return Gmail(
        connection: GmailConnection.fromJson(json[r'connection']),
      );
    }
    return null;
  }

  static List<Gmail> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Gmail>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Gmail.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Gmail> mapFromJson(dynamic json) {
    final map = <String, Gmail>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Gmail.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Gmail-objects as value to a dart map
  static Map<String, List<Gmail>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Gmail>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Gmail.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'connection',
  };
}
