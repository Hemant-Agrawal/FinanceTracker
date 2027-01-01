//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SavingsCheck {
  /// Returns a new [SavingsCheck] instance.
  SavingsCheck({
    required this.accountId,
    required this.account,
    required this.spaceName,
    required this.canEdit,
    required this.rate,
    required this.paid,
  });

  String accountId;

  String account;

  String spaceName;

  bool canEdit;

  /// In hundredths of a percent, as typed.
  int? rate;

  SavingsPaid? paid;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SavingsCheck &&
          other.accountId == accountId &&
          other.account == account &&
          other.spaceName == spaceName &&
          other.canEdit == canEdit &&
          other.rate == rate &&
          other.paid == paid;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (account.hashCode) +
      (spaceName.hashCode) +
      (canEdit.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (paid == null ? 0 : paid!.hashCode);

  @override
  String toString() =>
      'SavingsCheck[accountId=$accountId, account=$account, spaceName=$spaceName, canEdit=$canEdit, rate=$rate, paid=$paid]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'spaceName'] = this.spaceName;

    json[r'canEdit'] = this.canEdit;
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    } else {
      json[r'rate'] = null;
    }
    if (this.paid != null) {
      json[r'paid'] = this.paid;
    } else {
      json[r'paid'] = null;
    }
    return json;
  }

  /// Returns a new [SavingsCheck] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SavingsCheck? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "SavingsCheck[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "SavingsCheck[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "SavingsCheck[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "SavingsCheck[account]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "SavingsCheck[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "SavingsCheck[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "SavingsCheck[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "SavingsCheck[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'rate'), 'Required key "SavingsCheck[rate]" is missing from JSON.');
        assert(json.containsKey(r'paid'), 'Required key "SavingsCheck[paid]" is missing from JSON.');
        return true;
      }());

      return SavingsCheck(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        rate: mapValueOfType<int>(json, r'rate'),
        paid: SavingsPaid.fromJson(json[r'paid']),
      );
    }
    return null;
  }

  static List<SavingsCheck> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SavingsCheck>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SavingsCheck.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SavingsCheck> mapFromJson(dynamic json) {
    final map = <String, SavingsCheck>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SavingsCheck.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SavingsCheck-objects as value to a dart map
  static Map<String, List<SavingsCheck>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SavingsCheck>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SavingsCheck.listFromJson(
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
    'spaceName',
    'canEdit',
    'rate',
    'paid',
  };
}
