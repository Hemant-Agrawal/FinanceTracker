//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Asset {
  /// Returns a new [Asset] instance.
  Asset({
    required this.accountId,
    required this.spaceId,
    required this.spaceName,
    required this.name,
    required this.holder,
    required this.canEdit,
    required this.kind,
    required this.value,
    required this.valueDate,
    required this.moved,
    required this.invested,
    required this.gain,
    required this.yearlyReturn,
    required this.maturesOn,
    required this.maturityValue,
    required this.closedOn,
    required this.provider,
    required this.rate,
    required this.monthly,
    required this.monthsLeft,
  });

  /// It has an account of its own.
  String accountId;

  String spaceId;

  String spaceName;

  String name;

  String? holder;

  bool canEdit;

  AssetKind kind;

  /// The last typed value, with what moved since. Below zero for a loan.
  int value;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String valueDate;

  /// Moved in after the last typed value, less what was taken out.
  int moved;

  /// Whole paise, so 12550 is ₹125.50.
  int? invested;

  /// Whole paise, so 12550 is ₹125.50.
  int? gain;

  /// In percent a year (XIRR). Empty when it is not known.
  num? yearlyReturn;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? maturesOn;

  /// Whole paise, so 12550 is ₹125.50.
  int? maturityValue;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String? closedOn;

  /// Bank, insurer or lender.
  String? provider;

  /// In hundredths of a percent, so 850 is 8.5%.
  int? rate;

  /// The EMI of a loan, or what goes into a recurring deposit each month.
  int? monthly;

  int? monthsLeft;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Asset &&
          other.accountId == accountId &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.name == name &&
          other.holder == holder &&
          other.canEdit == canEdit &&
          other.kind == kind &&
          other.value == value &&
          other.valueDate == valueDate &&
          other.moved == moved &&
          other.invested == invested &&
          other.gain == gain &&
          other.yearlyReturn == yearlyReturn &&
          other.maturesOn == maturesOn &&
          other.maturityValue == maturityValue &&
          other.closedOn == closedOn &&
          other.provider == provider &&
          other.rate == rate &&
          other.monthly == monthly &&
          other.monthsLeft == monthsLeft;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (name.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (canEdit.hashCode) +
      (kind.hashCode) +
      (value.hashCode) +
      (valueDate.hashCode) +
      (moved.hashCode) +
      (invested == null ? 0 : invested!.hashCode) +
      (gain == null ? 0 : gain!.hashCode) +
      (yearlyReturn == null ? 0 : yearlyReturn!.hashCode) +
      (maturesOn == null ? 0 : maturesOn!.hashCode) +
      (maturityValue == null ? 0 : maturityValue!.hashCode) +
      (closedOn == null ? 0 : closedOn!.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (monthly == null ? 0 : monthly!.hashCode) +
      (monthsLeft == null ? 0 : monthsLeft!.hashCode);

  @override
  String toString() =>
      'Asset[accountId=$accountId, spaceId=$spaceId, spaceName=$spaceName, name=$name, holder=$holder, canEdit=$canEdit, kind=$kind, value=$value, valueDate=$valueDate, moved=$moved, invested=$invested, gain=$gain, yearlyReturn=$yearlyReturn, maturesOn=$maturesOn, maturityValue=$maturityValue, closedOn=$closedOn, provider=$provider, rate=$rate, monthly=$monthly, monthsLeft=$monthsLeft]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'accountId'] = this.accountId;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'name'] = this.name;
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    } else {
      json[r'holder'] = null;
    }

    json[r'canEdit'] = this.canEdit;

    json[r'kind'] = this.kind;

    json[r'value'] = this.value;

    json[r'valueDate'] = this.valueDate;

    json[r'moved'] = this.moved;
    if (this.invested != null) {
      json[r'invested'] = this.invested;
    } else {
      json[r'invested'] = null;
    }
    if (this.gain != null) {
      json[r'gain'] = this.gain;
    } else {
      json[r'gain'] = null;
    }
    if (this.yearlyReturn != null) {
      json[r'yearlyReturn'] = this.yearlyReturn;
    } else {
      json[r'yearlyReturn'] = null;
    }
    if (this.maturesOn != null) {
      json[r'maturesOn'] = this.maturesOn;
    } else {
      json[r'maturesOn'] = null;
    }
    if (this.maturityValue != null) {
      json[r'maturityValue'] = this.maturityValue;
    } else {
      json[r'maturityValue'] = null;
    }
    if (this.closedOn != null) {
      json[r'closedOn'] = this.closedOn;
    } else {
      json[r'closedOn'] = null;
    }
    if (this.provider != null) {
      json[r'provider'] = this.provider;
    } else {
      json[r'provider'] = null;
    }
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    } else {
      json[r'rate'] = null;
    }
    if (this.monthly != null) {
      json[r'monthly'] = this.monthly;
    } else {
      json[r'monthly'] = null;
    }
    if (this.monthsLeft != null) {
      json[r'monthsLeft'] = this.monthsLeft;
    } else {
      json[r'monthsLeft'] = null;
    }
    return json;
  }

  /// Returns a new [Asset] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Asset? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'accountId'), 'Required key "Asset[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "Asset[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Asset[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Asset[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Asset[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Asset[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Asset[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Asset[name]" has a null value in JSON.');
        assert(json.containsKey(r'holder'), 'Required key "Asset[holder]" is missing from JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Asset[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Asset[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Asset[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Asset[kind]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "Asset[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "Asset[value]" has a null value in JSON.');
        assert(json.containsKey(r'valueDate'), 'Required key "Asset[valueDate]" is missing from JSON.');
        assert(json[r'valueDate'] != null, 'Required key "Asset[valueDate]" has a null value in JSON.');
        assert(json.containsKey(r'moved'), 'Required key "Asset[moved]" is missing from JSON.');
        assert(json[r'moved'] != null, 'Required key "Asset[moved]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "Asset[invested]" is missing from JSON.');
        assert(json.containsKey(r'gain'), 'Required key "Asset[gain]" is missing from JSON.');
        assert(json.containsKey(r'yearlyReturn'), 'Required key "Asset[yearlyReturn]" is missing from JSON.');
        assert(json.containsKey(r'maturesOn'), 'Required key "Asset[maturesOn]" is missing from JSON.');
        assert(json.containsKey(r'maturityValue'), 'Required key "Asset[maturityValue]" is missing from JSON.');
        assert(json.containsKey(r'closedOn'), 'Required key "Asset[closedOn]" is missing from JSON.');
        assert(json.containsKey(r'provider'), 'Required key "Asset[provider]" is missing from JSON.');
        assert(json.containsKey(r'rate'), 'Required key "Asset[rate]" is missing from JSON.');
        assert(json.containsKey(r'monthly'), 'Required key "Asset[monthly]" is missing from JSON.');
        assert(json.containsKey(r'monthsLeft'), 'Required key "Asset[monthsLeft]" is missing from JSON.');
        return true;
      }());

      return Asset(
        accountId: mapValueOfType<String>(json, r'accountId')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        name: mapValueOfType<String>(json, r'name')!,
        holder: mapValueOfType<String>(json, r'holder'),
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        kind: AssetKind.fromJson(json[r'kind'])!,
        value: mapValueOfType<int>(json, r'value')!,
        valueDate: mapValueOfType<String>(json, r'valueDate')!,
        moved: mapValueOfType<int>(json, r'moved')!,
        invested: mapValueOfType<int>(json, r'invested'),
        gain: mapValueOfType<int>(json, r'gain'),
        yearlyReturn: json[r'yearlyReturn'] == null ? null : num.parse('${json[r'yearlyReturn']}'),
        maturesOn: mapValueOfType<String>(json, r'maturesOn'),
        maturityValue: mapValueOfType<int>(json, r'maturityValue'),
        closedOn: mapValueOfType<String>(json, r'closedOn'),
        provider: mapValueOfType<String>(json, r'provider'),
        rate: mapValueOfType<int>(json, r'rate'),
        monthly: mapValueOfType<int>(json, r'monthly'),
        monthsLeft: mapValueOfType<int>(json, r'monthsLeft'),
      );
    }
    return null;
  }

  static List<Asset> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Asset>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Asset.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Asset> mapFromJson(dynamic json) {
    final map = <String, Asset>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Asset.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Asset-objects as value to a dart map
  static Map<String, List<Asset>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Asset>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Asset.listFromJson(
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
    'spaceId',
    'spaceName',
    'name',
    'holder',
    'canEdit',
    'kind',
    'value',
    'valueDate',
    'moved',
    'invested',
    'gain',
    'yearlyReturn',
    'maturesOn',
    'maturityValue',
    'closedOn',
    'provider',
    'rate',
    'monthly',
    'monthsLeft',
  };
}
