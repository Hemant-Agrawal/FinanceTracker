//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum DashboardPeriod {
  thisMonth._(r'this_month'),
  lastMonth._(r'last_month'),
  last30Days._(r'last_30_days'),
  last90Days._(r'last_90_days'),
  last6Months._(r'last_6_months'),
  last12Months._(r'last_12_months'),
  thisFy._(r'this_fy'),
  lastFy._(r'last_fy'),
  thisYear._(r'this_year'),
  lastYear._(r'last_year'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const DashboardPeriod._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [DashboardPeriod] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static DashboardPeriod? fromJson(dynamic value) => DashboardPeriodTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [DashboardPeriod]
  /// that were successfully decoded from the passed [JSON][json].
  static List<DashboardPeriod> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DashboardPeriod>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DashboardPeriod.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [DashboardPeriod] to String,
/// and [decode] dynamic data back to [DashboardPeriod].
class DashboardPeriodTypeTransformer {
  factory DashboardPeriodTypeTransformer() => _instance ??= const DashboardPeriodTypeTransformer._();

  const DashboardPeriodTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(DashboardPeriod data) => data._value;

  /// Returns the instance of [DashboardPeriod] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  DashboardPeriod? decode(dynamic data, {bool allowNull = true}) {
    if (data is DashboardPeriod) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'this_month':
          return DashboardPeriod.thisMonth;
        case r'last_month':
          return DashboardPeriod.lastMonth;
        case r'last_30_days':
          return DashboardPeriod.last30Days;
        case r'last_90_days':
          return DashboardPeriod.last90Days;
        case r'last_6_months':
          return DashboardPeriod.last6Months;
        case r'last_12_months':
          return DashboardPeriod.last12Months;
        case r'this_fy':
          return DashboardPeriod.thisFy;
        case r'last_fy':
          return DashboardPeriod.lastFy;
        case r'this_year':
          return DashboardPeriod.thisYear;
        case r'last_year':
          return DashboardPeriod.lastYear;
        case r'unknown_default_open_api':
          return DashboardPeriod.unknownDefaultOpenApi;
        default:
          return DashboardPeriod.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static DashboardPeriodTypeTransformer? _instance;
}
