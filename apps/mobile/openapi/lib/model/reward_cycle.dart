//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardCycle {
  /// Returns a new [RewardCycle] instance.
  RewardCycle({
    required this.from,
    required this.to,
    required this.spent,
    required this.earned,
    required this.worth,
    required this.lost,
    required this.received,
    this.parts = const [],
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// Whole paise, so 12550 is ₹125.50.
  int spent;

  /// Paise for cashback, or points.
  int earned;

  /// Whole paise, so 12550 is ₹125.50.
  int worth;

  /// What the caps took away.
  int lost;

  /// What the bank really gave. Empty when nobody entered it.
  int? received;

  List<RewardPart> parts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardCycle &&
          other.from == from &&
          other.to == to &&
          other.spent == spent &&
          other.earned == earned &&
          other.worth == worth &&
          other.lost == lost &&
          other.received == received &&
          _deepEquality.equals(other.parts, parts);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) +
      (to.hashCode) +
      (spent.hashCode) +
      (earned.hashCode) +
      (worth.hashCode) +
      (lost.hashCode) +
      (received == null ? 0 : received!.hashCode) +
      (parts.hashCode);

  @override
  String toString() =>
      'RewardCycle[from=$from, to=$to, spent=$spent, earned=$earned, worth=$worth, lost=$lost, received=$received, parts=$parts]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'spent'] = this.spent;

    json[r'earned'] = this.earned;

    json[r'worth'] = this.worth;

    json[r'lost'] = this.lost;
    if (this.received != null) {
      json[r'received'] = this.received;
    } else {
      json[r'received'] = null;
    }

    json[r'parts'] = this.parts;
    return json;
  }

  /// Returns a new [RewardCycle] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardCycle? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "RewardCycle[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "RewardCycle[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "RewardCycle[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "RewardCycle[to]" has a null value in JSON.');
        assert(json.containsKey(r'spent'), 'Required key "RewardCycle[spent]" is missing from JSON.');
        assert(json[r'spent'] != null, 'Required key "RewardCycle[spent]" has a null value in JSON.');
        assert(json.containsKey(r'earned'), 'Required key "RewardCycle[earned]" is missing from JSON.');
        assert(json[r'earned'] != null, 'Required key "RewardCycle[earned]" has a null value in JSON.');
        assert(json.containsKey(r'worth'), 'Required key "RewardCycle[worth]" is missing from JSON.');
        assert(json[r'worth'] != null, 'Required key "RewardCycle[worth]" has a null value in JSON.');
        assert(json.containsKey(r'lost'), 'Required key "RewardCycle[lost]" is missing from JSON.');
        assert(json[r'lost'] != null, 'Required key "RewardCycle[lost]" has a null value in JSON.');
        assert(json.containsKey(r'received'), 'Required key "RewardCycle[received]" is missing from JSON.');
        assert(json.containsKey(r'parts'), 'Required key "RewardCycle[parts]" is missing from JSON.');
        assert(json[r'parts'] != null, 'Required key "RewardCycle[parts]" has a null value in JSON.');
        return true;
      }());

      return RewardCycle(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        spent: mapValueOfType<int>(json, r'spent')!,
        earned: mapValueOfType<int>(json, r'earned')!,
        worth: mapValueOfType<int>(json, r'worth')!,
        lost: mapValueOfType<int>(json, r'lost')!,
        received: mapValueOfType<int>(json, r'received'),
        parts: RewardPart.listFromJson(json[r'parts']),
      );
    }
    return null;
  }

  static List<RewardCycle> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardCycle>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardCycle.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardCycle> mapFromJson(dynamic json) {
    final map = <String, RewardCycle>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardCycle.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardCycle-objects as value to a dart map
  static Map<String, List<RewardCycle>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardCycle>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardCycle.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'spent',
    'earned',
    'worth',
    'lost',
    'received',
    'parts',
  };
}
