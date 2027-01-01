//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultAccess {
  /// Returns a new [VaultAccess] instance.
  VaultAccess({
    required this.at,
    required this.who,
    required this.isMe,
    required this.what,
    required this.person,
  });

  /// A moment, as an ISO date and time in UTC.
  String at;

  String who;

  bool isMe;

  VaultAction what;

  /// Whom it was shared with.
  String? person;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VaultAccess &&
          other.at == at &&
          other.who == who &&
          other.isMe == isMe &&
          other.what == what &&
          other.person == person;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (at.hashCode) + (who.hashCode) + (isMe.hashCode) + (what.hashCode) + (person == null ? 0 : person!.hashCode);

  @override
  String toString() => 'VaultAccess[at=$at, who=$who, isMe=$isMe, what=$what, person=$person]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'at'] = this.at;

    json[r'who'] = this.who;

    json[r'isMe'] = this.isMe;

    json[r'what'] = this.what;
    if (this.person != null) {
      json[r'person'] = this.person;
    } else {
      json[r'person'] = null;
    }
    return json;
  }

  /// Returns a new [VaultAccess] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultAccess? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'at'), 'Required key "VaultAccess[at]" is missing from JSON.');
        assert(json[r'at'] != null, 'Required key "VaultAccess[at]" has a null value in JSON.');
        assert(json.containsKey(r'who'), 'Required key "VaultAccess[who]" is missing from JSON.');
        assert(json[r'who'] != null, 'Required key "VaultAccess[who]" has a null value in JSON.');
        assert(json.containsKey(r'isMe'), 'Required key "VaultAccess[isMe]" is missing from JSON.');
        assert(json[r'isMe'] != null, 'Required key "VaultAccess[isMe]" has a null value in JSON.');
        assert(json.containsKey(r'what'), 'Required key "VaultAccess[what]" is missing from JSON.');
        assert(json[r'what'] != null, 'Required key "VaultAccess[what]" has a null value in JSON.');
        assert(json.containsKey(r'person'), 'Required key "VaultAccess[person]" is missing from JSON.');
        return true;
      }());

      return VaultAccess(
        at: mapValueOfType<String>(json, r'at')!,
        who: mapValueOfType<String>(json, r'who')!,
        isMe: mapValueOfType<bool>(json, r'isMe')!,
        what: VaultAction.fromJson(json[r'what'])!,
        person: mapValueOfType<String>(json, r'person'),
      );
    }
    return null;
  }

  static List<VaultAccess> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultAccess>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultAccess.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultAccess> mapFromJson(dynamic json) {
    final map = <String, VaultAccess>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultAccess.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultAccess-objects as value to a dart map
  static Map<String, List<VaultAccess>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultAccess>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultAccess.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'at',
    'who',
    'isMe',
    'what',
    'person',
  };
}
