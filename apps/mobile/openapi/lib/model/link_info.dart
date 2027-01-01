//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LinkInfo {
  /// Returns a new [LinkInfo] instance.
  LinkInfo({
    required this.kind,
    required this.spaceName,
    required this.allowsSignup,
  });

  LinkKind kind;

  /// Empty when it only lets someone new make a login.
  String? spaceName;

  /// Without it, only someone who has a login here can use it.
  bool allowsSignup;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LinkInfo && other.kind == kind && other.spaceName == spaceName && other.allowsSignup == allowsSignup;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) + (spaceName == null ? 0 : spaceName!.hashCode) + (allowsSignup.hashCode);

  @override
  String toString() => 'LinkInfo[kind=$kind, spaceName=$spaceName, allowsSignup=$allowsSignup]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;
    if (this.spaceName != null) {
      json[r'spaceName'] = this.spaceName;
    } else {
      json[r'spaceName'] = null;
    }

    json[r'allowsSignup'] = this.allowsSignup;
    return json;
  }

  /// Returns a new [LinkInfo] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LinkInfo? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "LinkInfo[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "LinkInfo[kind]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "LinkInfo[spaceName]" is missing from JSON.');
        assert(json.containsKey(r'allowsSignup'), 'Required key "LinkInfo[allowsSignup]" is missing from JSON.');
        assert(json[r'allowsSignup'] != null, 'Required key "LinkInfo[allowsSignup]" has a null value in JSON.');
        return true;
      }());

      return LinkInfo(
        kind: LinkKind.fromJson(json[r'kind'])!,
        spaceName: mapValueOfType<String>(json, r'spaceName'),
        allowsSignup: mapValueOfType<bool>(json, r'allowsSignup')!,
      );
    }
    return null;
  }

  static List<LinkInfo> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LinkInfo>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LinkInfo.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LinkInfo> mapFromJson(dynamic json) {
    final map = <String, LinkInfo>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LinkInfo.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LinkInfo-objects as value to a dart map
  static Map<String, List<LinkInfo>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LinkInfo>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LinkInfo.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'kind',
    'spaceName',
    'allowsSignup',
  };
}
