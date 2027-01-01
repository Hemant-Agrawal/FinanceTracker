//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DueItem {
  /// Returns a new [DueItem] instance.
  DueItem({
    required this.billId,
    required this.spaceId,
    required this.name,
    required this.kind,
    required this.amount,
    required this.dueDate,
    required this.account,
    required this.shortBy,
    required this.isNext,
    required this.canEdit,
  });

  String billId;

  String spaceId;

  String name;

  BillKind kind;

  /// Whole paise, so 12550 is ₹125.50.
  int amount;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String dueDate;

  String account;

  /// Whole paise the paying account falls short. Zero when covered or not known.
  int shortBy;

  /// Only the oldest open payment of a bill can be marked as paid.
  bool isNext;

  bool canEdit;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DueItem &&
          other.billId == billId &&
          other.spaceId == spaceId &&
          other.name == name &&
          other.kind == kind &&
          other.amount == amount &&
          other.dueDate == dueDate &&
          other.account == account &&
          other.shortBy == shortBy &&
          other.isNext == isNext &&
          other.canEdit == canEdit;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (billId.hashCode) +
      (spaceId.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (amount.hashCode) +
      (dueDate.hashCode) +
      (account.hashCode) +
      (shortBy.hashCode) +
      (isNext.hashCode) +
      (canEdit.hashCode);

  @override
  String toString() =>
      'DueItem[billId=$billId, spaceId=$spaceId, name=$name, kind=$kind, amount=$amount, dueDate=$dueDate, account=$account, shortBy=$shortBy, isNext=$isNext, canEdit=$canEdit]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'billId'] = this.billId;

    json[r'spaceId'] = this.spaceId;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;

    json[r'dueDate'] = this.dueDate;

    json[r'account'] = this.account;

    json[r'shortBy'] = this.shortBy;

    json[r'isNext'] = this.isNext;

    json[r'canEdit'] = this.canEdit;
    return json;
  }

  /// Returns a new [DueItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DueItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'billId'), 'Required key "DueItem[billId]" is missing from JSON.');
        assert(json[r'billId'] != null, 'Required key "DueItem[billId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "DueItem[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "DueItem[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "DueItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "DueItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "DueItem[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "DueItem[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "DueItem[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "DueItem[amount]" has a null value in JSON.');
        assert(json.containsKey(r'dueDate'), 'Required key "DueItem[dueDate]" is missing from JSON.');
        assert(json[r'dueDate'] != null, 'Required key "DueItem[dueDate]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "DueItem[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "DueItem[account]" has a null value in JSON.');
        assert(json.containsKey(r'shortBy'), 'Required key "DueItem[shortBy]" is missing from JSON.');
        assert(json[r'shortBy'] != null, 'Required key "DueItem[shortBy]" has a null value in JSON.');
        assert(json.containsKey(r'isNext'), 'Required key "DueItem[isNext]" is missing from JSON.');
        assert(json[r'isNext'] != null, 'Required key "DueItem[isNext]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "DueItem[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "DueItem[canEdit]" has a null value in JSON.');
        return true;
      }());

      return DueItem(
        billId: mapValueOfType<String>(json, r'billId')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: BillKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        dueDate: mapValueOfType<String>(json, r'dueDate')!,
        account: mapValueOfType<String>(json, r'account')!,
        shortBy: mapValueOfType<int>(json, r'shortBy')!,
        isNext: mapValueOfType<bool>(json, r'isNext')!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
      );
    }
    return null;
  }

  static List<DueItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DueItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DueItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DueItem> mapFromJson(dynamic json) {
    final map = <String, DueItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DueItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DueItem-objects as value to a dart map
  static Map<String, List<DueItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DueItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DueItem.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'billId',
    'spaceId',
    'name',
    'kind',
    'amount',
    'dueDate',
    'account',
    'shortBy',
    'isNext',
    'canEdit',
  };
}
