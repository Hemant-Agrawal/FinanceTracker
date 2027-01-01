//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class GmailInput {
  /// Returns a new [GmailInput] instance.
  GmailInput({
    required this.clientId,
    required this.clientSecret,
  });

  String clientId;

  String clientSecret;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is GmailInput && other.clientId == clientId && other.clientSecret == clientSecret;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (clientId.hashCode) + (clientSecret.hashCode);

  @override
  String toString() => 'GmailInput[clientId=$clientId, clientSecret=$clientSecret]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'clientId'] = this.clientId;

    json[r'clientSecret'] = this.clientSecret;
    return json;
  }

  /// Returns a new [GmailInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GmailInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'clientId'), 'Required key "GmailInput[clientId]" is missing from JSON.');
        assert(json[r'clientId'] != null, 'Required key "GmailInput[clientId]" has a null value in JSON.');
        assert(json.containsKey(r'clientSecret'), 'Required key "GmailInput[clientSecret]" is missing from JSON.');
        assert(json[r'clientSecret'] != null, 'Required key "GmailInput[clientSecret]" has a null value in JSON.');
        return true;
      }());

      return GmailInput(
        clientId: mapValueOfType<String>(json, r'clientId')!,
        clientSecret: mapValueOfType<String>(json, r'clientSecret')!,
      );
    }
    return null;
  }

  static List<GmailInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GmailInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GmailInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GmailInput> mapFromJson(dynamic json) {
    final map = <String, GmailInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GmailInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GmailInput-objects as value to a dart map
  static Map<String, List<GmailInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GmailInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GmailInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'clientId',
    'clientSecret',
  };
}
