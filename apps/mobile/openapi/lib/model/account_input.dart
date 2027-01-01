//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AccountInput {
  /// Returns a new [AccountInput] instance.
  AccountInput({
    required this.spaceId,
    required this.name,
    required this.kind,
    this.holder,
    this.currency = CurrencyCode.INR,
    this.rate,
    this.openingBalance = 0,
    required this.date,
  });

  String spaceId;

  String name;

  NewAccountKind kind;

  String? holder;

  CurrencyCode currency;

  /// Minimum value: 0
  /// Maximum value: 100000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? rate;

  /// Minimum value: -1000000000000
  /// Maximum value: 1000000000000
  int openingBalance;

  String date;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AccountInput &&
          other.spaceId == spaceId &&
          other.name == name &&
          other.kind == kind &&
          other.holder == holder &&
          other.currency == currency &&
          other.rate == rate &&
          other.openingBalance == openingBalance &&
          other.date == date;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) +
      (name.hashCode) +
      (kind.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (currency.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (openingBalance.hashCode) +
      (date.hashCode);

  @override
  String toString() =>
      'AccountInput[spaceId=$spaceId, name=$name, kind=$kind, holder=$holder, currency=$currency, rate=$rate, openingBalance=$openingBalance, date=$date]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    }

    json[r'currency'] = this.currency;
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    }

    json[r'openingBalance'] = this.openingBalance;

    json[r'date'] = this.date;
    return json;
  }

  /// Returns a new [AccountInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AccountInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "AccountInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "AccountInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "AccountInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "AccountInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "AccountInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "AccountInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "AccountInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "AccountInput[date]" has a null value in JSON.');
        return true;
      }());

      return AccountInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: NewAccountKind.fromJson(json[r'kind'])!,
        holder: mapValueOfType<String>(json, r'holder'),
        currency: CurrencyCode.fromJson(json[r'currency']) ?? CurrencyCode.INR,
        rate: mapValueOfType<int>(json, r'rate'),
        openingBalance: mapValueOfType<int>(json, r'openingBalance') ?? 0,
        date: mapValueOfType<String>(json, r'date')!,
      );
    }
    return null;
  }

  static List<AccountInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AccountInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AccountInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AccountInput> mapFromJson(dynamic json) {
    final map = <String, AccountInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AccountInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AccountInput-objects as value to a dart map
  static Map<String, List<AccountInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AccountInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AccountInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spaceId',
    'name',
    'kind',
    'date',
  };
}
