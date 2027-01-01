//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverTrustee {
  /// Returns a new [HandoverTrustee] instance.
  HandoverTrustee({
    required this.userId,
    required this.name,
    required this.waitDays,
    required this.state,
    required this.askedAt,
    required this.opensAt,
  });

  String userId;

  String name;

  int waitDays;

  HandoverState state;

  /// A moment, as an ISO date and time in UTC.
  String? askedAt;

  /// A moment, as an ISO date and time in UTC.
  String? opensAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverTrustee &&
          other.userId == userId &&
          other.name == name &&
          other.waitDays == waitDays &&
          other.state == state &&
          other.askedAt == askedAt &&
          other.opensAt == opensAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (userId.hashCode) +
      (name.hashCode) +
      (waitDays.hashCode) +
      (state.hashCode) +
      (askedAt == null ? 0 : askedAt!.hashCode) +
      (opensAt == null ? 0 : opensAt!.hashCode);

  @override
  String toString() =>
      'HandoverTrustee[userId=$userId, name=$name, waitDays=$waitDays, state=$state, askedAt=$askedAt, opensAt=$opensAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'userId'] = this.userId;

    json[r'name'] = this.name;

    json[r'waitDays'] = this.waitDays;

    json[r'state'] = this.state;
    if (this.askedAt != null) {
      json[r'askedAt'] = this.askedAt;
    } else {
      json[r'askedAt'] = null;
    }
    if (this.opensAt != null) {
      json[r'opensAt'] = this.opensAt;
    } else {
      json[r'opensAt'] = null;
    }
    return json;
  }

  /// Returns a new [HandoverTrustee] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverTrustee? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'userId'), 'Required key "HandoverTrustee[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "HandoverTrustee[userId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "HandoverTrustee[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "HandoverTrustee[name]" has a null value in JSON.');
        assert(json.containsKey(r'waitDays'), 'Required key "HandoverTrustee[waitDays]" is missing from JSON.');
        assert(json[r'waitDays'] != null, 'Required key "HandoverTrustee[waitDays]" has a null value in JSON.');
        assert(json.containsKey(r'state'), 'Required key "HandoverTrustee[state]" is missing from JSON.');
        assert(json[r'state'] != null, 'Required key "HandoverTrustee[state]" has a null value in JSON.');
        assert(json.containsKey(r'askedAt'), 'Required key "HandoverTrustee[askedAt]" is missing from JSON.');
        assert(json.containsKey(r'opensAt'), 'Required key "HandoverTrustee[opensAt]" is missing from JSON.');
        return true;
      }());

      return HandoverTrustee(
        userId: mapValueOfType<String>(json, r'userId')!,
        name: mapValueOfType<String>(json, r'name')!,
        waitDays: mapValueOfType<int>(json, r'waitDays')!,
        state: HandoverState.fromJson(json[r'state'])!,
        askedAt: mapValueOfType<String>(json, r'askedAt'),
        opensAt: mapValueOfType<String>(json, r'opensAt'),
      );
    }
    return null;
  }

  static List<HandoverTrustee> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverTrustee>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverTrustee.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverTrustee> mapFromJson(dynamic json) {
    final map = <String, HandoverTrustee>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverTrustee.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverTrustee-objects as value to a dart map
  static Map<String, List<HandoverTrustee>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverTrustee>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverTrustee.listFromJson(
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
    'name',
    'waitDays',
    'state',
    'askedAt',
    'opensAt',
  };
}
