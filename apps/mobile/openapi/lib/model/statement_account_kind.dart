//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum StatementAccountKind {
  bank._(r'bank'),
  card._(r'card'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const StatementAccountKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [StatementAccountKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static StatementAccountKind? fromJson(dynamic value) => StatementAccountKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [StatementAccountKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<StatementAccountKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StatementAccountKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StatementAccountKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [StatementAccountKind] to String,
/// and [decode] dynamic data back to [StatementAccountKind].
class StatementAccountKindTypeTransformer {
  factory StatementAccountKindTypeTransformer() => _instance ??= const StatementAccountKindTypeTransformer._();

  const StatementAccountKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(StatementAccountKind data) => data._value;

  /// Returns the instance of [StatementAccountKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  StatementAccountKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is StatementAccountKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'bank':
          return StatementAccountKind.bank;
        case r'card':
          return StatementAccountKind.card;
        case r'unknown_default_open_api':
          return StatementAccountKind.unknownDefaultOpenApi;
        default:
          return StatementAccountKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static StatementAccountKindTypeTransformer? _instance;
}
