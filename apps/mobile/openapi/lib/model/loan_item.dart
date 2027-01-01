//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoanItem {
  /// Returns a new [LoanItem] instance.
  LoanItem({
    required this.accountId,
    required this.name,
    required this.spaceId,
    required this.kind,
    required this.provider,
    required this.owed,
    required this.valueDate,
    required this.rate,
    required this.emi,
    required this.plan,
    required this.endsOn,
    required this.start,
  });

  String accountId;

  String name;

  String spaceId;

  AssetKind kind;

  String? provider;

  /// Whole paise, so 12550 is ₹125.50.
  int owed;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String valueDate;

  /// In hundredths of a percent, so 850 is 8.5%.
  int? rate;

  /// Whole paise, so 12550 is ₹125.50.
  int? emi;

  /// Empty when the rate or EMI is missing, or does not cover the interest.
  LoanPlan? plan;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? endsOn;

  LoanStart start;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LoanItem &&
          other.accountId == accountId &&
          other.name == name &&
          other.spaceId == spaceId &&
          other.kind == kind &&
          other.provider == provider &&
          other.owed == owed &&
          other.valueDate == valueDate &&
          other.rate == rate &&
          other.emi == emi &&
          other.plan == plan &&
          other.endsOn == endsOn &&
          other.start == start;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (name.hashCode) +
      (spaceId.hashCode) +
      (kind.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (owed.hashCode) +
      (valueDate.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (emi == null ? 0 : emi!.hashCode) +
      (plan == null ? 0 : plan!.hashCode) +
      (endsOn == null ? 0 : endsOn!.hashCode) +
      (start.hashCode);

  @override
  String toString() =>
      'LoanItem[accountId=$accountId, name=$name, spaceId=$spaceId, kind=$kind, provider=$provider, owed=$owed, valueDate=$valueDate, rate=$rate, emi=$emi, plan=$plan, endsOn=$endsOn, start=$start]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'name'] = this.name;

    json[r'spaceId'] = this.spaceId;

    json[r'kind'] = this.kind;
    if (this.provider != null) {
      json[r'provider'] = this.provider;
    } else {
      json[r'provider'] = null;
    }

    json[r'owed'] = this.owed;

    json[r'valueDate'] = this.valueDate;
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    } else {
      json[r'rate'] = null;
    }
    if (this.emi != null) {
      json[r'emi'] = this.emi;
    } else {
      json[r'emi'] = null;
    }
    if (this.plan != null) {
      json[r'plan'] = this.plan;
    } else {
      json[r'plan'] = null;
    }
    if (this.endsOn != null) {
      json[r'endsOn'] = this.endsOn;
    } else {
      json[r'endsOn'] = null;
    }

    json[r'start'] = this.start;
    return json;
  }

  /// Returns a new [LoanItem] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static LoanItem? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "LoanItem[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "LoanItem[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "LoanItem[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "LoanItem[name]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "LoanItem[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "LoanItem[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "LoanItem[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "LoanItem[kind]" has a null value in JSON.');
        assert(json.containsKey(r'provider'), 'Required key "LoanItem[provider]" is missing from JSON.');
        assert(json.containsKey(r'owed'), 'Required key "LoanItem[owed]" is missing from JSON.');
        assert(json[r'owed'] != null, 'Required key "LoanItem[owed]" has a null value in JSON.');
        assert(json.containsKey(r'valueDate'), 'Required key "LoanItem[valueDate]" is missing from JSON.');
        assert(json[r'valueDate'] != null, 'Required key "LoanItem[valueDate]" has a null value in JSON.');
        assert(json.containsKey(r'rate'), 'Required key "LoanItem[rate]" is missing from JSON.');
        assert(json.containsKey(r'emi'), 'Required key "LoanItem[emi]" is missing from JSON.');
        assert(json.containsKey(r'plan'), 'Required key "LoanItem[plan]" is missing from JSON.');
        assert(json.containsKey(r'endsOn'), 'Required key "LoanItem[endsOn]" is missing from JSON.');
        assert(json.containsKey(r'start'), 'Required key "LoanItem[start]" is missing from JSON.');
        assert(json[r'start'] != null, 'Required key "LoanItem[start]" has a null value in JSON.');
        return true;
      }());

      return LoanItem(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        name: mapValueOfType<String>(json, r'name')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        kind: AssetKind.fromJson(json[r'kind'])!,
        provider: mapValueOfType<String>(json, r'provider'),
        owed: mapValueOfType<int>(json, r'owed')!,
        valueDate: mapValueOfType<String>(json, r'valueDate')!,
        rate: mapValueOfType<int>(json, r'rate'),
        emi: mapValueOfType<int>(json, r'emi'),
        plan: LoanPlan.fromJson(json[r'plan']),
        endsOn: mapValueOfType<String>(json, r'endsOn'),
        start: LoanStart.fromJson(json[r'start'])!,
      );
    }
    return null;
  }

  static List<LoanItem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <LoanItem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = LoanItem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, LoanItem> mapFromJson(dynamic json) {
    final map = <String, LoanItem>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = LoanItem.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of LoanItem-objects as value to a dart map
  static Map<String, List<LoanItem>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<LoanItem>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = LoanItem.listFromJson(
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
    'name',
    'spaceId',
    'kind',
    'provider',
    'owed',
    'valueDate',
    'rate',
    'emi',
    'plan',
    'endsOn',
    'start',
  };
}
