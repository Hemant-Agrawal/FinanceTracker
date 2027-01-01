//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ForeignAmount {
  /// Returns a new [ForeignAmount] instance.
  ForeignAmount({
    required this.currency,
    required this.decimals,
    required this.amount,
  });

  /// Three letters, such as USD.
  String currency;

  /// How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar.
  int decimals;

  /// Whole units of the smallest coin of the currency, see `decimals`.
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ForeignAmount && other.currency == currency && other.decimals == decimals && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (currency.hashCode) + (decimals.hashCode) + (amount.hashCode);

  @override
  String toString() => 'ForeignAmount[currency=$currency, decimals=$decimals, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'currency'] = this.currency;

    json[r'decimals'] = this.decimals;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [ForeignAmount] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ForeignAmount? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'currency'), 'Required key "ForeignAmount[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "ForeignAmount[currency]" has a null value in JSON.');
        assert(json.containsKey(r'decimals'), 'Required key "ForeignAmount[decimals]" is missing from JSON.');
        assert(json[r'decimals'] != null, 'Required key "ForeignAmount[decimals]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ForeignAmount[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ForeignAmount[amount]" has a null value in JSON.');
        return true;
      }());

      return ForeignAmount(
        currency: mapValueOfType<String>(json, r'currency')!,
        decimals: mapValueOfType<int>(json, r'decimals')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<ForeignAmount> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ForeignAmount>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ForeignAmount.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ForeignAmount> mapFromJson(dynamic json) {
    final map = <String, ForeignAmount>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ForeignAmount.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ForeignAmount-objects as value to a dart map
  static Map<String, List<ForeignAmount>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ForeignAmount>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ForeignAmount.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'currency',
    'decimals',
    'amount',
  };
}
