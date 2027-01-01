//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum StatementDoubt {
  account._(r'account'),
  new_._(r'new'),
  gone._(r'gone'),
  differs._(r'differs'),
  unread._(r'unread'),
  sender._(r'sender'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const StatementDoubt._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [StatementDoubt] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static StatementDoubt? fromJson(dynamic value) => StatementDoubtTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [StatementDoubt]
  /// that were successfully decoded from the passed [JSON][json].
  static List<StatementDoubt> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StatementDoubt>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StatementDoubt.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [StatementDoubt] to String,
/// and [decode] dynamic data back to [StatementDoubt].
class StatementDoubtTypeTransformer {
  factory StatementDoubtTypeTransformer() => _instance ??= const StatementDoubtTypeTransformer._();

  const StatementDoubtTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(StatementDoubt data) => data._value;

  /// Returns the instance of [StatementDoubt] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  StatementDoubt? decode(dynamic data, {bool allowNull = true}) {
    if (data is StatementDoubt) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'account':
          return StatementDoubt.account;
        case r'new':
          return StatementDoubt.new_;
        case r'gone':
          return StatementDoubt.gone;
        case r'differs':
          return StatementDoubt.differs;
        case r'unread':
          return StatementDoubt.unread;
        case r'sender':
          return StatementDoubt.sender;
        case r'unknown_default_open_api':
          return StatementDoubt.unknownDefaultOpenApi;
        default:
          return StatementDoubt.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static StatementDoubtTypeTransformer? _instance;
}
