//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CreatedLink {
  /// Returns a new [CreatedLink] instance.
  CreatedLink({
    required this.url,
    required this.expiresAt,
    this.emailed,
  });

  String url;

  /// A moment, as an ISO date and time in UTC.
  String expiresAt;

  /// Whether it was sent by email. Missing when that was not asked for.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  bool? emailed;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CreatedLink && other.url == url && other.expiresAt == expiresAt && other.emailed == emailed;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (url.hashCode) + (expiresAt.hashCode) + (emailed == null ? 0 : emailed!.hashCode);

  @override
  String toString() => 'CreatedLink[url=$url, expiresAt=$expiresAt, emailed=$emailed]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'url'] = this.url;

    json[r'expiresAt'] = this.expiresAt;
    if (this.emailed != null) {
      json[r'emailed'] = this.emailed;
    }
    return json;
  }

  /// Returns a new [CreatedLink] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CreatedLink? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'url'), 'Required key "CreatedLink[url]" is missing from JSON.');
        assert(json[r'url'] != null, 'Required key "CreatedLink[url]" has a null value in JSON.');
        assert(json.containsKey(r'expiresAt'), 'Required key "CreatedLink[expiresAt]" is missing from JSON.');
        assert(json[r'expiresAt'] != null, 'Required key "CreatedLink[expiresAt]" has a null value in JSON.');
        return true;
      }());

      return CreatedLink(
        url: mapValueOfType<String>(json, r'url')!,
        expiresAt: mapValueOfType<String>(json, r'expiresAt')!,
        emailed: mapValueOfType<bool>(json, r'emailed'),
      );
    }
    return null;
  }

  static List<CreatedLink> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CreatedLink>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CreatedLink.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CreatedLink> mapFromJson(dynamic json) {
    final map = <String, CreatedLink>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CreatedLink.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CreatedLink-objects as value to a dart map
  static Map<String, List<CreatedLink>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CreatedLink>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CreatedLink.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'url',
    'expiresAt',
  };
}
