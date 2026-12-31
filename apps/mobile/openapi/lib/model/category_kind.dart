//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum CategoryKind {
  expense._(r'expense'),
  income._(r'income'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const CategoryKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [CategoryKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static CategoryKind? fromJson(dynamic value) => CategoryKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [CategoryKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<CategoryKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CategoryKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CategoryKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [CategoryKind] to String,
/// and [decode] dynamic data back to [CategoryKind].
class CategoryKindTypeTransformer {
  factory CategoryKindTypeTransformer() => _instance ??= const CategoryKindTypeTransformer._();

  const CategoryKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(CategoryKind data) => data._value;

  /// Returns the instance of [CategoryKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  CategoryKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is CategoryKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'expense':
          return CategoryKind.expense;
        case r'income':
          return CategoryKind.income;
        case r'unknown_default_open_api':
          return CategoryKind.unknownDefaultOpenApi;
        default:
          return CategoryKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static CategoryKindTypeTransformer? _instance;
}
