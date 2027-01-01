//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum Frequency {
  once._(r'once'),
  weekly._(r'weekly'),
  monthly._(r'monthly'),
  quarterly._(r'quarterly'),
  halfYearly._(r'half_yearly'),
  yearly._(r'yearly'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const Frequency._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [Frequency] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static Frequency? fromJson(dynamic value) => FrequencyTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [Frequency]
  /// that were successfully decoded from the passed [JSON][json].
  static List<Frequency> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Frequency>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Frequency.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [Frequency] to String,
/// and [decode] dynamic data back to [Frequency].
class FrequencyTypeTransformer {
  factory FrequencyTypeTransformer() => _instance ??= const FrequencyTypeTransformer._();

  const FrequencyTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(Frequency data) => data._value;

  /// Returns the instance of [Frequency] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  Frequency? decode(dynamic data, {bool allowNull = true}) {
    if (data is Frequency) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'once':
          return Frequency.once;
        case r'weekly':
          return Frequency.weekly;
        case r'monthly':
          return Frequency.monthly;
        case r'quarterly':
          return Frequency.quarterly;
        case r'half_yearly':
          return Frequency.halfYearly;
        case r'yearly':
          return Frequency.yearly;
        case r'unknown_default_open_api':
          return Frequency.unknownDefaultOpenApi;
        default:
          return Frequency.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static FrequencyTypeTransformer? _instance;
}
