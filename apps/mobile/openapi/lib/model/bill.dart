//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Bill {
  /// Returns a new [Bill] instance.
  Bill({
    required this.id,
    required this.spaceId,
    required this.spaceName,
    required this.name,
    required this.kind,
    required this.amount,
    required this.accountId,
    required this.account,
    required this.target,
    required this.targetId,
    required this.frequency,
    required this.nextDue,
    required this.endDate,
    required this.remindDaysBefore,
    required this.responsibleId,
    required this.responsible,
    required this.canEdit,
    required this.last,
  });

  String id;

  String spaceId;

  String spaceName;

  String name;

  BillKind kind;

  /// Whole paise that are usually paid. The real amount is entered when paying.
  int amount;

  String accountId;

  String account;

  /// Category of the spending, or the account a SIP or card payment goes to.
  String target;

  String targetId;

  Frequency frequency;

  /// The oldest payment that is not done yet. Empty once the bill has ended.
  String? nextDue;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? endDate;

  int remindDaysBefore;

  /// Who gets the reminders. Empty means every owner of the space.
  String? responsibleId;

  String? responsible;

  bool canEdit;

  /// The last payment or skip, which can be undone.
  LastPayment? last;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Bill &&
          other.id == id &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.name == name &&
          other.kind == kind &&
          other.amount == amount &&
          other.accountId == accountId &&
          other.account == account &&
          other.target == target &&
          other.targetId == targetId &&
          other.frequency == frequency &&
          other.nextDue == nextDue &&
          other.endDate == endDate &&
          other.remindDaysBefore == remindDaysBefore &&
          other.responsibleId == responsibleId &&
          other.responsible == responsible &&
          other.canEdit == canEdit &&
          other.last == last;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (amount.hashCode) +
      (accountId.hashCode) +
      (account.hashCode) +
      (target.hashCode) +
      (targetId.hashCode) +
      (frequency.hashCode) +
      (nextDue == null ? 0 : nextDue!.hashCode) +
      (endDate == null ? 0 : endDate!.hashCode) +
      (remindDaysBefore.hashCode) +
      (responsibleId == null ? 0 : responsibleId!.hashCode) +
      (responsible == null ? 0 : responsible!.hashCode) +
      (canEdit.hashCode) +
      (last == null ? 0 : last!.hashCode);

  @override
  String toString() =>
      'Bill[id=$id, spaceId=$spaceId, spaceName=$spaceName, name=$name, kind=$kind, amount=$amount, accountId=$accountId, account=$account, target=$target, targetId=$targetId, frequency=$frequency, nextDue=$nextDue, endDate=$endDate, remindDaysBefore=$remindDaysBefore, responsibleId=$responsibleId, responsible=$responsible, canEdit=$canEdit, last=$last]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'amount'] = this.amount;

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;

    json[r'target'] = this.target;

    json[r'targetId'] = this.targetId;

    json[r'frequency'] = this.frequency;
    if (this.nextDue != null) {
      json[r'nextDue'] = this.nextDue;
    } else {
      json[r'nextDue'] = null;
    }
    if (this.endDate != null) {
      json[r'endDate'] = this.endDate;
    } else {
      json[r'endDate'] = null;
    }

    json[r'remindDaysBefore'] = this.remindDaysBefore;
    if (this.responsibleId != null) {
      json[r'responsibleId'] = this.responsibleId;
    } else {
      json[r'responsibleId'] = null;
    }
    if (this.responsible != null) {
      json[r'responsible'] = this.responsible;
    } else {
      json[r'responsible'] = null;
    }

    json[r'canEdit'] = this.canEdit;
    if (this.last != null) {
      json[r'last'] = this.last;
    } else {
      json[r'last'] = null;
    }
    return json;
  }

  /// Returns a new [Bill] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Bill? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Bill[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Bill[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Bill[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Bill[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Bill[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Bill[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Bill[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Bill[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Bill[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Bill[kind]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "Bill[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "Bill[amount]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "Bill[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "Bill[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "Bill[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "Bill[account]" has a null value in JSON.');
        assert(json.containsKey(r'target'), 'Required key "Bill[target]" is missing from JSON.');
        assert(json[r'target'] != null, 'Required key "Bill[target]" has a null value in JSON.');
        assert(json.containsKey(r'targetId'), 'Required key "Bill[targetId]" is missing from JSON.');
        assert(json[r'targetId'] != null, 'Required key "Bill[targetId]" has a null value in JSON.');
        assert(json.containsKey(r'frequency'), 'Required key "Bill[frequency]" is missing from JSON.');
        assert(json[r'frequency'] != null, 'Required key "Bill[frequency]" has a null value in JSON.');
        assert(json.containsKey(r'nextDue'), 'Required key "Bill[nextDue]" is missing from JSON.');
        assert(json.containsKey(r'endDate'), 'Required key "Bill[endDate]" is missing from JSON.');
        assert(json.containsKey(r'remindDaysBefore'), 'Required key "Bill[remindDaysBefore]" is missing from JSON.');
        assert(json[r'remindDaysBefore'] != null, 'Required key "Bill[remindDaysBefore]" has a null value in JSON.');
        assert(json.containsKey(r'responsibleId'), 'Required key "Bill[responsibleId]" is missing from JSON.');
        assert(json.containsKey(r'responsible'), 'Required key "Bill[responsible]" is missing from JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Bill[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Bill[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'last'), 'Required key "Bill[last]" is missing from JSON.');
        return true;
      }());

      return Bill(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: BillKind.fromJson(json[r'kind'])!,
        amount: mapValueOfType<int>(json, r'amount')!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        target: mapValueOfType<String>(json, r'target')!,
        targetId: mapValueOfType<String>(json, r'targetId')!,
        frequency: Frequency.fromJson(json[r'frequency'])!,
        nextDue: mapValueOfType<String>(json, r'nextDue'),
        endDate: mapValueOfType<String>(json, r'endDate'),
        remindDaysBefore: mapValueOfType<int>(json, r'remindDaysBefore')!,
        responsibleId: mapValueOfType<String>(json, r'responsibleId'),
        responsible: mapValueOfType<String>(json, r'responsible'),
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        last: LastPayment.fromJson(json[r'last']),
      );
    }
    return null;
  }

  static List<Bill> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Bill>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Bill.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Bill> mapFromJson(dynamic json) {
    final map = <String, Bill>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Bill.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Bill-objects as value to a dart map
  static Map<String, List<Bill>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Bill>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Bill.listFromJson(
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
    'name',
    'kind',
    'amount',
    'accountId',
    'account',
    'target',
    'targetId',
    'frequency',
    'nextDue',
    'endDate',
    'remindDaysBefore',
    'responsibleId',
    'responsible',
    'canEdit',
    'last',
  };
}
