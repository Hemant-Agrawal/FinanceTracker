//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SpareMoney {
  /// Returns a new [SpareMoney] instance.
  SpareMoney({
    required this.accountId,
    required this.account,
    required this.spaceId,
    required this.amount,
  });

  String accountId;

  String account;

  String spaceId;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SpareMoney &&
          other.accountId == accountId &&
          other.account == account &&
          other.spaceId == spaceId &&
          other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) + (account.hashCode) + (spaceId.hashCode) + (amount.hashCode);

  @override
  String toString() => 'SpareMoney[accountId=$accountId, account=$account, spaceId=$spaceId, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'spaceId'] = this.spaceId;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [SpareMoney] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SpareMoney? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "SpareMoney[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "SpareMoney[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "SpareMoney[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "SpareMoney[account]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "SpareMoney[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "SpareMoney[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "SpareMoney[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "SpareMoney[amount]" has a null value in JSON.');
        return true;
      }());

      return SpareMoney(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<SpareMoney> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SpareMoney>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SpareMoney.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SpareMoney> mapFromJson(dynamic json) {
    final map = <String, SpareMoney>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SpareMoney.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SpareMoney-objects as value to a dart map
  static Map<String, List<SpareMoney>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SpareMoney>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SpareMoney.listFromJson(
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
    'amount',
  };
}
