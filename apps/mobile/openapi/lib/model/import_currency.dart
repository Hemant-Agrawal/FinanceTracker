//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportCurrency {
  /// Returns a new [ImportCurrency] instance.
  ImportCurrency({
    required this.currency,
    required this.decimals,
  });

  String currency;

  int decimals;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is ImportCurrency && other.currency == currency && other.decimals == decimals;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (currency.hashCode) + (decimals.hashCode);

  @override
  String toString() => 'ImportCurrency[currency=$currency, decimals=$decimals]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'currency'] = this.currency;

    json[r'decimals'] = this.decimals;
    return json;
  }

  /// Returns a new [ImportCurrency] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportCurrency? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'currency'), 'Required key "ImportCurrency[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "ImportCurrency[currency]" has a null value in JSON.');
        assert(json.containsKey(r'decimals'), 'Required key "ImportCurrency[decimals]" is missing from JSON.');
        assert(json[r'decimals'] != null, 'Required key "ImportCurrency[decimals]" has a null value in JSON.');
        return true;
      }());

      return ImportCurrency(
        currency: mapValueOfType<String>(json, r'currency')!,
        decimals: mapValueOfType<int>(json, r'decimals')!,
      );
    }
    return null;
  }

  static List<ImportCurrency> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportCurrency>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportCurrency.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportCurrency> mapFromJson(dynamic json) {
    final map = <String, ImportCurrency>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportCurrency.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportCurrency-objects as value to a dart map
  static Map<String, List<ImportCurrency>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportCurrency>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportCurrency.listFromJson(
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
  };
}
