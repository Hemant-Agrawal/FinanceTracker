//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Goal {
  /// Returns a new [Goal] instance.
  Goal({
    required this.id,
    required this.spaceId,
    required this.spaceName,
    required this.canEdit,
    required this.name,
    required this.target,
    required this.targetDate,
    required this.saved,
    required this.monthly,
    this.shares = const [],
    this.accounts = const [],
    required this.finished,
  });

  String id;

  String spaceId;

  String spaceName;

  bool canEdit;

  String name;

  /// Whole paise, so 12550 is ₹125.50.
  int target;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? targetDate;

  /// Whole paise: balances of its accounts, plus what was put aside by hand.
  int saved;

  /// Whole paise to put aside each month. Empty without a date, when it has passed, or when done.
  int? monthly;

  /// Who put in how much. Adds up to `saved`.
  List<GoalShare> shares;

  List<GoalAccount> accounts;

  bool finished;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Goal &&
          other.id == id &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.canEdit == canEdit &&
          other.name == name &&
          other.target == target &&
          other.targetDate == targetDate &&
          other.saved == saved &&
          other.monthly == monthly &&
          _deepEquality.equals(other.shares, shares) &&
          _deepEquality.equals(other.accounts, accounts) &&
          other.finished == finished;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (canEdit.hashCode) +
      (name.hashCode) +
      (target.hashCode) +
      (targetDate == null ? 0 : targetDate!.hashCode) +
      (saved.hashCode) +
      (monthly == null ? 0 : monthly!.hashCode) +
      (shares.hashCode) +
      (accounts.hashCode) +
      (finished.hashCode);

  @override
  String toString() =>
      'Goal[id=$id, spaceId=$spaceId, spaceName=$spaceName, canEdit=$canEdit, name=$name, target=$target, targetDate=$targetDate, saved=$saved, monthly=$monthly, shares=$shares, accounts=$accounts, finished=$finished]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'canEdit'] = this.canEdit;

    json[r'name'] = this.name;

    json[r'target'] = this.target;
    if (this.targetDate != null) {
      json[r'targetDate'] = this.targetDate;
    } else {
      json[r'targetDate'] = null;
    }

    json[r'saved'] = this.saved;
    if (this.monthly != null) {
      json[r'monthly'] = this.monthly;
    } else {
      json[r'monthly'] = null;
    }

    json[r'shares'] = this.shares;

    json[r'accounts'] = this.accounts;

    json[r'finished'] = this.finished;
    return json;
  }

  /// Returns a new [Goal] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Goal? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Goal[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Goal[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Goal[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Goal[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Goal[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Goal[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Goal[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Goal[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Goal[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Goal[name]" has a null value in JSON.');
        assert(json.containsKey(r'target'), 'Required key "Goal[target]" is missing from JSON.');
        assert(json[r'target'] != null, 'Required key "Goal[target]" has a null value in JSON.');
        assert(json.containsKey(r'targetDate'), 'Required key "Goal[targetDate]" is missing from JSON.');
        assert(json.containsKey(r'saved'), 'Required key "Goal[saved]" is missing from JSON.');
        assert(json[r'saved'] != null, 'Required key "Goal[saved]" has a null value in JSON.');
        assert(json.containsKey(r'monthly'), 'Required key "Goal[monthly]" is missing from JSON.');
        assert(json.containsKey(r'shares'), 'Required key "Goal[shares]" is missing from JSON.');
        assert(json[r'shares'] != null, 'Required key "Goal[shares]" has a null value in JSON.');
        assert(json.containsKey(r'accounts'), 'Required key "Goal[accounts]" is missing from JSON.');
        assert(json[r'accounts'] != null, 'Required key "Goal[accounts]" has a null value in JSON.');
        assert(json.containsKey(r'finished'), 'Required key "Goal[finished]" is missing from JSON.');
        assert(json[r'finished'] != null, 'Required key "Goal[finished]" has a null value in JSON.');
        return true;
      }());

      return Goal(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        name: mapValueOfType<String>(json, r'name')!,
        target: mapValueOfType<int>(json, r'target')!,
        targetDate: mapValueOfType<String>(json, r'targetDate'),
        saved: mapValueOfType<int>(json, r'saved')!,
        monthly: mapValueOfType<int>(json, r'monthly'),
        shares: GoalShare.listFromJson(json[r'shares']),
        accounts: GoalAccount.listFromJson(json[r'accounts']),
        finished: mapValueOfType<bool>(json, r'finished')!,
      );
    }
    return null;
  }

  static List<Goal> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Goal>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Goal.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Goal> mapFromJson(dynamic json) {
    final map = <String, Goal>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Goal.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Goal-objects as value to a dart map
  static Map<String, List<Goal>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Goal>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Goal.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'spaceId',
    'spaceName',
    'canEdit',
    'name',
    'target',
    'targetDate',
    'saved',
    'monthly',
    'shares',
    'accounts',
    'finished',
  };
}
