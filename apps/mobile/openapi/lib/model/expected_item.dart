//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ExpectedItem {
  /// Returns a new [ExpectedItem] instance.
  ExpectedItem({
    required this.date,
    required this.spaceId,
    required this.name,
    required this.kind,
    required this.amount,
    required this.account,
    required this.billId,
    required this.isLate,
    required this.isCounted,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String spaceId;

  String name;

  ExpectedKind kind;

  /// Whole paise. Above zero for money that comes in.
  int amount;

  String? account;

  String? billId;

  /// Was due before today. Counted today.
  bool isLate;

  /// A deposit that matures is only shown, because it is not known where the money goes.
  bool isCounted;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ExpectedItem &&
          other.date == date &&
          other.spaceId == spaceId &&
          other.name == name &&
          other.kind == kind &&
          other.amount == amount &&
          other.account == account &&
          other.billId == billId &&
          other.isLate == isLate &&
          other.isCounted == isCounted;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) +
      (spaceId.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (amount.hashCode) +
      (account == null ? 0 : account!.hashCode) +
      (billId == null ? 0 : billId!.hashCode) +
      (isLate.hashCode) +
      (isCounted.hashCode);

  @override
  String toString() =>
      'ExpectedItem[date=$date, spaceId=$spaceId, name=$name, kind=$kind, amount=$amount, account=$account, billId=$billId, isLate=$isLate, isCounted=$isCounted]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'spaceId'] = this.spaceId;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;
    if (this.account != null) {
      json[r'account'] = this.account;
    } else {
      json[r'account'] = null;
    }
    if (this.billId != null) {
      json[r'billId'] = this.billId;
    } else {
      json[r'billId'] = null;
    }

    json[r'isLate'] = this.isLate;

    json[r'isCounted'] = this.isCounted;
    return json;
  }

  /// Returns a new [ExpectedItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ExpectedItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "ExpectedItem[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "ExpectedItem[date]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "ExpectedItem[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "ExpectedItem[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "ExpectedItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "ExpectedItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "ExpectedItem[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "ExpectedItem[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ExpectedItem[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ExpectedItem[amount]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "ExpectedItem[account]" is missing from JSON.');
        assert(json.containsKey(r'billId'), 'Required key "ExpectedItem[billId]" is missing from JSON.');
        assert(json.containsKey(r'isLate'), 'Required key "ExpectedItem[isLate]" is missing from JSON.');
        assert(json[r'isLate'] != null, 'Required key "ExpectedItem[isLate]" has a null value in JSON.');
        assert(json.containsKey(r'isCounted'), 'Required key "ExpectedItem[isCounted]" is missing from JSON.');
        assert(json[r'isCounted'] != null, 'Required key "ExpectedItem[isCounted]" has a null value in JSON.');
        return true;
      }());

      return ExpectedItem(
        date: mapValueOfType<String>(json, r'date')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: ExpectedKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        account: mapValueOfType<String>(json, r'account'),
        billId: mapValueOfType<String>(json, r'billId'),
        isLate: mapValueOfType<bool>(json, r'isLate')!,
        isCounted: mapValueOfType<bool>(json, r'isCounted')!,
      );
    }
    return null;
  }

  static List<ExpectedItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ExpectedItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ExpectedItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ExpectedItem> mapFromJson(dynamic json) {
    final map = <String, ExpectedItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ExpectedItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ExpectedItem-objects as value to a dart map
  static Map<String, List<ExpectedItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ExpectedItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ExpectedItem.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'spaceId',
    'name',
    'kind',
    'amount',
    'account',
    'billId',
    'isLate',
    'isCounted',
  };
}
