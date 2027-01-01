//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardOffer {
  /// Returns a new [RewardOffer] instance.
  RewardOffer({
    required this.accountId,
    required this.account,
    required this.kind,
    required this.earned,
    required this.worth,
    required this.label,
    required this.left,
  });

  String accountId;

  String account;

  RewardKind kind;

  /// Paise for cashback, or points.
  int earned;

  /// Whole paise, so 12550 is ₹125.50.
  int worth;

  /// Which rate decides.
  String label;

  /// What can still be earned in this statement. Empty without a cap.
  int? left;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RewardOffer &&
          other.accountId == accountId &&
          other.account == account &&
          other.kind == kind &&
          other.earned == earned &&
          other.worth == worth &&
          other.label == label &&
          other.left == left;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (account.hashCode) +
      (kind.hashCode) +
      (earned.hashCode) +
      (worth.hashCode) +
      (label.hashCode) +
      (left == null ? 0 : left!.hashCode);

  @override
  String toString() =>
      'RewardOffer[accountId=$accountId, account=$account, kind=$kind, earned=$earned, worth=$worth, label=$label, left=$left]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'kind'] = this.kind;

    json[r'earned'] = this.earned;

    json[r'worth'] = this.worth;

    json[r'label'] = this.label;
    if (this.left != null) {
      json[r'left'] = this.left;
    } else {
      json[r'left'] = null;
    }
    return json;
  }

  /// Returns a new [RewardOffer] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RewardOffer? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "RewardOffer[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "RewardOffer[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "RewardOffer[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "RewardOffer[account]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "RewardOffer[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "RewardOffer[kind]" has a null value in JSON.');
        assert(json.containsKey(r'earned'), 'Required key "RewardOffer[earned]" is missing from JSON.');
        assert(json[r'earned'] != null, 'Required key "RewardOffer[earned]" has a null value in JSON.');
        assert(json.containsKey(r'worth'), 'Required key "RewardOffer[worth]" is missing from JSON.');
        assert(json[r'worth'] != null, 'Required key "RewardOffer[worth]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "RewardOffer[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "RewardOffer[label]" has a null value in JSON.');
        assert(json.containsKey(r'left'), 'Required key "RewardOffer[left]" is missing from JSON.');
        return true;
      }());

      return RewardOffer(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        kind: RewardKind.fromJson(json[r'kind'])!,
        earned: mapValueOfType<int>(json, r'earned')!,
        worth: mapValueOfType<int>(json, r'worth')!,
        label: mapValueOfType<String>(json, r'label')!,
        left: mapValueOfType<int>(json, r'left'),
      );
    }
    return null;
  }

  static List<RewardOffer> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RewardOffer>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RewardOffer.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RewardOffer> mapFromJson(dynamic json) {
    final map = <String, RewardOffer>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RewardOffer.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RewardOffer-objects as value to a dart map
  static Map<String, List<RewardOffer>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RewardOffer>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RewardOffer.listFromJson(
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
    'kind',
    'earned',
    'worth',
    'label',
    'left',
  };
}
