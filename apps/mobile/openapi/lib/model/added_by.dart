//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AddedBy {
  user._(r'user'),
  ai._(r'ai'),
  import_._(r'import'),
  message._(r'message'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AddedBy._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AddedBy] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AddedBy? fromJson(dynamic value) => AddedByTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AddedBy]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AddedBy> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AddedBy>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AddedBy.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AddedBy] to String,
/// and [decode] dynamic data back to [AddedBy].
class AddedByTypeTransformer {
  factory AddedByTypeTransformer() => _instance ??= const AddedByTypeTransformer._();

  const AddedByTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AddedBy data) => data._value;

  /// Returns the instance of [AddedBy] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AddedBy? decode(dynamic data, {bool allowNull = true}) {
    if (data is AddedBy) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'user':
          return AddedBy.user;
        case r'ai':
          return AddedBy.ai;
        case r'import':
          return AddedBy.import_;
        case r'message':
          return AddedBy.message;
        case r'unknown_default_open_api':
          return AddedBy.unknownDefaultOpenApi;
        default:
          return AddedBy.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AddedByTypeTransformer? _instance;
}
