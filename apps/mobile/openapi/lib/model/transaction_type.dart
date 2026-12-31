//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

/// opening: what an account started with. It cannot be changed here.
enum TransactionType {
  expense._(r'expense'),
  income._(r'income'),
  transfer._(r'transfer'),
  opening._(r'opening'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const TransactionType._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [TransactionType] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static TransactionType? fromJson(dynamic value) => TransactionTypeTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [TransactionType]
  /// that were successfully decoded from the passed [JSON][json].
  static List<TransactionType> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TransactionType>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TransactionType.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [TransactionType] to String,
/// and [decode] dynamic data back to [TransactionType].
class TransactionTypeTypeTransformer {
  factory TransactionTypeTypeTransformer() => _instance ??= const TransactionTypeTypeTransformer._();

  const TransactionTypeTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(TransactionType data) => data._value;

  /// Returns the instance of [TransactionType] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  TransactionType? decode(dynamic data, {bool allowNull = true}) {
    if (data is TransactionType) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'expense':
          return TransactionType.expense;
        case r'income':
          return TransactionType.income;
        case r'transfer':
          return TransactionType.transfer;
        case r'opening':
          return TransactionType.opening;
        case r'unknown_default_open_api':
          return TransactionType.unknownDefaultOpenApi;
        default:
          return TransactionType.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static TransactionTypeTypeTransformer? _instance;
}
