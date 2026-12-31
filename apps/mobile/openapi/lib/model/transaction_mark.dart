//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum TransactionMark {
  split._(r'split'),
  family._(r'family'),
  refund._(r'refund'),
  files._(r'files'),
  review._(r'review'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const TransactionMark._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [TransactionMark] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static TransactionMark? fromJson(dynamic value) => TransactionMarkTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [TransactionMark]
  /// that were successfully decoded from the passed [JSON][json].
  static List<TransactionMark> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TransactionMark>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TransactionMark.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [TransactionMark] to String,
/// and [decode] dynamic data back to [TransactionMark].
class TransactionMarkTypeTransformer {
  factory TransactionMarkTypeTransformer() => _instance ??= const TransactionMarkTypeTransformer._();

  const TransactionMarkTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(TransactionMark data) => data._value;

  /// Returns the instance of [TransactionMark] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  TransactionMark? decode(dynamic data, {bool allowNull = true}) {
    if (data is TransactionMark) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'split':
          return TransactionMark.split;
        case r'family':
          return TransactionMark.family;
        case r'refund':
          return TransactionMark.refund;
        case r'files':
          return TransactionMark.files;
        case r'review':
          return TransactionMark.review;
        case r'unknown_default_open_api':
          return TransactionMark.unknownDefaultOpenApi;
        default:
          return TransactionMark.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static TransactionMarkTypeTransformer? _instance;
}
