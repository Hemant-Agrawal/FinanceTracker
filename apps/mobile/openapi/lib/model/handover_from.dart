//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverFrom {
  /// Returns a new [HandoverFrom] instance.
  HandoverFrom({
    required this.ownerId,
    required this.ownerName,
    required this.waitDays,
    required this.state,
    required this.opensAt,
    required this.askAgainAt,
  });

  String ownerId;

  String ownerName;

  int waitDays;

  HandoverState state;

  /// A moment, as an ISO date and time in UTC.
  String? opensAt;

  /// After a no, when asking is possible again.
  String? askAgainAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverFrom &&
          other.ownerId == ownerId &&
          other.ownerName == ownerName &&
          other.waitDays == waitDays &&
          other.state == state &&
          other.opensAt == opensAt &&
          other.askAgainAt == askAgainAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (ownerId.hashCode) +
      (ownerName.hashCode) +
      (waitDays.hashCode) +
      (state.hashCode) +
      (opensAt == null ? 0 : opensAt!.hashCode) +
      (askAgainAt == null ? 0 : askAgainAt!.hashCode);

  @override
  String toString() =>
      'HandoverFrom[ownerId=$ownerId, ownerName=$ownerName, waitDays=$waitDays, state=$state, opensAt=$opensAt, askAgainAt=$askAgainAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'ownerId'] = this.ownerId;

    json[r'ownerName'] = this.ownerName;

    json[r'waitDays'] = this.waitDays;

    json[r'state'] = this.state;
    if (this.opensAt != null) {
      json[r'opensAt'] = this.opensAt;
    } else {
      json[r'opensAt'] = null;
    }
    if (this.askAgainAt != null) {
      json[r'askAgainAt'] = this.askAgainAt;
    } else {
      json[r'askAgainAt'] = null;
    }
    return json;
  }

  /// Returns a new [HandoverFrom] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverFrom? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'ownerId'), 'Required key "HandoverFrom[ownerId]" is missing from JSON.');
        assert(json[r'ownerId'] != null, 'Required key "HandoverFrom[ownerId]" has a null value in JSON.');
        assert(json.containsKey(r'ownerName'), 'Required key "HandoverFrom[ownerName]" is missing from JSON.');
        assert(json[r'ownerName'] != null, 'Required key "HandoverFrom[ownerName]" has a null value in JSON.');
        assert(json.containsKey(r'waitDays'), 'Required key "HandoverFrom[waitDays]" is missing from JSON.');
        assert(json[r'waitDays'] != null, 'Required key "HandoverFrom[waitDays]" has a null value in JSON.');
        assert(json.containsKey(r'state'), 'Required key "HandoverFrom[state]" is missing from JSON.');
        assert(json[r'state'] != null, 'Required key "HandoverFrom[state]" has a null value in JSON.');
        assert(json.containsKey(r'opensAt'), 'Required key "HandoverFrom[opensAt]" is missing from JSON.');
        assert(json.containsKey(r'askAgainAt'), 'Required key "HandoverFrom[askAgainAt]" is missing from JSON.');
        return true;
      }());

      return HandoverFrom(
        ownerId: mapValueOfType<String>(json, r'ownerId')!,
        ownerName: mapValueOfType<String>(json, r'ownerName')!,
        waitDays: mapValueOfType<int>(json, r'waitDays')!,
        state: HandoverState.fromJson(json[r'state'])!,
        opensAt: mapValueOfType<String>(json, r'opensAt'),
        askAgainAt: mapValueOfType<String>(json, r'askAgainAt'),
      );
    }
    return null;
  }

  static List<HandoverFrom> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverFrom>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverFrom.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverFrom> mapFromJson(dynamic json) {
    final map = <String, HandoverFrom>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverFrom.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverFrom-objects as value to a dart map
  static Map<String, List<HandoverFrom>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverFrom>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverFrom.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'ownerId',
    'ownerName',
    'waitDays',
    'state',
    'opensAt',
    'askAgainAt',
  };
}
