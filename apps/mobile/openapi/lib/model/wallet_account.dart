//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletAccount {
  /// Returns a new [WalletAccount] instance.
  WalletAccount({
    required this.key,
    required this.name,
    required this.currency,
    required this.decimals,
    required this.rows,
    required this.total,
    required this.suggestion,
    required this.rate,
  });

  /// Names it in the import.
  String key;

  String name;

  /// Three letters, such as USD.
  String currency;

  /// How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar.
  int decimals;

  int rows;

  /// All rows added up. The file does not say what the account started with.
  int total;

  /// An account here with the same name and currency.
  String? suggestion;

  /// From the newest row. Empty for rupees, or when the file does not say.
  int? rate;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WalletAccount &&
          other.key == key &&
          other.name == name &&
          other.currency == currency &&
          other.decimals == decimals &&
          other.rows == rows &&
          other.total == total &&
          other.suggestion == suggestion &&
          other.rate == rate;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) +
      (name.hashCode) +
      (currency.hashCode) +
      (decimals.hashCode) +
      (rows.hashCode) +
      (total.hashCode) +
      (suggestion == null ? 0 : suggestion!.hashCode) +
      (rate == null ? 0 : rate!.hashCode);

  @override
  String toString() =>
      'WalletAccount[key=$key, name=$name, currency=$currency, decimals=$decimals, rows=$rows, total=$total, suggestion=$suggestion, rate=$rate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'name'] = this.name;

    json[r'currency'] = this.currency;

    json[r'decimals'] = this.decimals;

    json[r'rows'] = this.rows;

    json[r'total'] = this.total;
    if (this.suggestion != null) {
      json[r'suggestion'] = this.suggestion;
    } else {
      json[r'suggestion'] = null;
    }
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    } else {
      json[r'rate'] = null;
    }
    return json;
  }

  /// Returns a new [WalletAccount] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletAccount? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "WalletAccount[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "WalletAccount[key]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "WalletAccount[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "WalletAccount[name]" has a null value in JSON.');
        assert(json.containsKey(r'currency'), 'Required key "WalletAccount[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "WalletAccount[currency]" has a null value in JSON.');
        assert(json.containsKey(r'decimals'), 'Required key "WalletAccount[decimals]" is missing from JSON.');
        assert(json[r'decimals'] != null, 'Required key "WalletAccount[decimals]" has a null value in JSON.');
        assert(json.containsKey(r'rows'), 'Required key "WalletAccount[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "WalletAccount[rows]" has a null value in JSON.');
        assert(json.containsKey(r'total'), 'Required key "WalletAccount[total]" is missing from JSON.');
        assert(json[r'total'] != null, 'Required key "WalletAccount[total]" has a null value in JSON.');
        assert(json.containsKey(r'suggestion'), 'Required key "WalletAccount[suggestion]" is missing from JSON.');
        assert(json.containsKey(r'rate'), 'Required key "WalletAccount[rate]" is missing from JSON.');
        return true;
      }());

      return WalletAccount(
        key: mapValueOfType<String>(json, r'key')!,
        name: mapValueOfType<String>(json, r'name')!,
        currency: mapValueOfType<String>(json, r'currency')!,
        decimals: mapValueOfType<int>(json, r'decimals')!,
        rows: mapValueOfType<int>(json, r'rows')!,
        total: mapValueOfType<int>(json, r'total')!,
        suggestion: mapValueOfType<String>(json, r'suggestion'),
        rate: mapValueOfType<int>(json, r'rate'),
      );
    }
    return null;
  }

  static List<WalletAccount> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletAccount>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletAccount.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletAccount> mapFromJson(dynamic json) {
    final map = <String, WalletAccount>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletAccount.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletAccount-objects as value to a dart map
  static Map<String, List<WalletAccount>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletAccount>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletAccount.listFromJson(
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
    'name',
    'currency',
    'decimals',
    'rows',
    'total',
    'suggestion',
    'rate',
  };
}
