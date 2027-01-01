//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardCard {
  /// Returns a new [RewardCard] instance.
  RewardCard({
    required this.accountId,
    required this.account,
    required this.spaceId,
    required this.spaceName,
    required this.canEdit,
    required this.plan,
    required this.now,
    required this.last,
    required this.points,
  });

  String accountId;

  String account;

  String spaceId;

  String spaceName;

  bool canEdit;

  /// Empty until someone enters the rates.
  RewardPlan? plan;

  RewardCycle? now;

  /// The statement before, to compare with what the bank gave.
  RewardCycle? last;

  PointsBalance? points;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardCard &&
          other.accountId == accountId &&
          other.account == account &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.canEdit == canEdit &&
          other.plan == plan &&
          other.now == now &&
          other.last == last &&
          other.points == points;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (account.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (canEdit.hashCode) +
      (plan == null ? 0 : plan!.hashCode) +
      (now == null ? 0 : now!.hashCode) +
      (last == null ? 0 : last!.hashCode) +
      (points == null ? 0 : points!.hashCode);

  @override
  String toString() =>
      'RewardCard[accountId=$accountId, account=$account, spaceId=$spaceId, spaceName=$spaceName, canEdit=$canEdit, plan=$plan, now=$now, last=$last, points=$points]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'canEdit'] = this.canEdit;
    if (this.plan != null) {
      json[r'plan'] = this.plan;
    } else {
      json[r'plan'] = null;
    }
    if (this.now != null) {
      json[r'now'] = this.now;
    } else {
      json[r'now'] = null;
    }
    if (this.last != null) {
      json[r'last'] = this.last;
    } else {
      json[r'last'] = null;
    }
    if (this.points != null) {
      json[r'points'] = this.points;
    } else {
      json[r'points'] = null;
    }
    return json;
  }

  /// Returns a new [RewardCard] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardCard? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "RewardCard[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "RewardCard[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "RewardCard[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "RewardCard[account]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "RewardCard[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "RewardCard[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "RewardCard[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "RewardCard[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "RewardCard[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "RewardCard[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'plan'), 'Required key "RewardCard[plan]" is missing from JSON.');
        assert(json.containsKey(r'now'), 'Required key "RewardCard[now]" is missing from JSON.');
        assert(json.containsKey(r'last'), 'Required key "RewardCard[last]" is missing from JSON.');
        assert(json.containsKey(r'points'), 'Required key "RewardCard[points]" is missing from JSON.');
        return true;
      }());

      return RewardCard(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        plan: RewardPlan.fromJson(json[r'plan']),
        now: RewardCycle.fromJson(json[r'now']),
        last: RewardCycle.fromJson(json[r'last']),
        points: PointsBalance.fromJson(json[r'points']),
      );
    }
    return null;
  }

  static List<RewardCard> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardCard>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardCard.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardCard> mapFromJson(dynamic json) {
    final map = <String, RewardCard>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardCard.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardCard-objects as value to a dart map
  static Map<String, List<RewardCard>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardCard>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardCard.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'accountId',
    'account',
    'spaceId',
    'spaceName',
    'canEdit',
    'plan',
    'now',
    'last',
    'points',
  };
}
