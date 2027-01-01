//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BankFinding {
  /// Returns a new [BankFinding] instance.
  BankFinding({
    required this.key,
    required this.kind,
    required this.spaceId,
    required this.accountId,
    required this.account,
    required this.name,
    required this.date,
    required this.from,
    required this.amount,
    required this.expected,
    required this.actual,
    required this.done,
    required this.canEdit,
  });

  String key;

  BankFindingKind kind;

  String spaceId;

  String accountId;

  String account;

  String name;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? from;

  /// The fee, the second payment, or the difference.
  int amount;

  /// Whole paise, so 12550 is ₹125.50.
  int? expected;

  /// Whole paise, so 12550 is ₹125.50.
  int? actual;

  bool done;

  bool canEdit;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BankFinding &&
          other.key == key &&
          other.kind == kind &&
          other.spaceId == spaceId &&
          other.accountId == accountId &&
          other.account == account &&
          other.name == name &&
          other.date == date &&
          other.from == from &&
          other.amount == amount &&
          other.expected == expected &&
          other.actual == actual &&
          other.done == done &&
          other.canEdit == canEdit;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) +
      (kind.hashCode) +
      (spaceId.hashCode) +
      (accountId.hashCode) +
      (account.hashCode) +
      (name.hashCode) +
      (date.hashCode) +
      (from == null ? 0 : from!.hashCode) +
      (amount.hashCode) +
      (expected == null ? 0 : expected!.hashCode) +
      (actual == null ? 0 : actual!.hashCode) +
      (done.hashCode) +
      (canEdit.hashCode);

  @override
  String toString() =>
      'BankFinding[key=$key, kind=$kind, spaceId=$spaceId, accountId=$accountId, account=$account, name=$name, date=$date, from=$from, amount=$amount, expected=$expected, actual=$actual, done=$done, canEdit=$canEdit]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'kind'] = this.kind;

    json[r'spaceId'] = this.spaceId;

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'name'] = this.name;

    json[r'date'] = this.date;
    if (this.from != null) {
      json[r'from'] = this.from;
    } else {
      json[r'from'] = null;
    }

    json[r'amount'] = this.amount;
    if (this.expected != null) {
      json[r'expected'] = this.expected;
    } else {
      json[r'expected'] = null;
    }
    if (this.actual != null) {
      json[r'actual'] = this.actual;
    } else {
      json[r'actual'] = null;
    }

    json[r'done'] = this.done;

    json[r'canEdit'] = this.canEdit;
    return json;
  }

  /// Returns a new [BankFinding] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BankFinding? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "BankFinding[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "BankFinding[key]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "BankFinding[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "BankFinding[kind]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "BankFinding[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "BankFinding[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "BankFinding[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "BankFinding[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "BankFinding[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "BankFinding[account]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "BankFinding[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "BankFinding[name]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "BankFinding[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "BankFinding[date]" has a null value in JSON.');
        assert(json.containsKey(r'from'), 'Required key "BankFinding[from]" is missing from JSON.');
        assert(json.containsKey(r'amount'), 'Required key "BankFinding[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "BankFinding[amount]" has a null value in JSON.');
        assert(json.containsKey(r'expected'), 'Required key "BankFinding[expected]" is missing from JSON.');
        assert(json.containsKey(r'actual'), 'Required key "BankFinding[actual]" is missing from JSON.');
        assert(json.containsKey(r'done'), 'Required key "BankFinding[done]" is missing from JSON.');
        assert(json[r'done'] != null, 'Required key "BankFinding[done]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "BankFinding[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "BankFinding[canEdit]" has a null value in JSON.');
        return true;
      }());

      return BankFinding(
        key: mapValueOfType<String>(json, r'key')!,
        kind: BankFindingKind.fromJson(json[r'kind'])!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        name: mapValueOfType<String>(json, r'name')!,
        date: mapValueOfType<String>(json, r'date')!,
        from: mapValueOfType<String>(json, r'from'),
        amount: mapValueOfType<int>(json, r'amount')!,
        expected: mapValueOfType<int>(json, r'expected'),
        actual: mapValueOfType<int>(json, r'actual'),
        done: mapValueOfType<bool>(json, r'done')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
      );
    }
    return null;
  }

  static List<BankFinding> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BankFinding>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BankFinding.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BankFinding> mapFromJson(dynamic json) {
    final map = <String, BankFinding>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BankFinding.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BankFinding-objects as value to a dart map
  static Map<String, List<BankFinding>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BankFinding>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BankFinding.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'key',
    'kind',
    'spaceId',
    'accountId',
    'account',
    'name',
    'date',
    'from',
    'amount',
    'expected',
    'actual',
    'done',
    'canEdit',
  };
}
