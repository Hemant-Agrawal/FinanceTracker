//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum VaultAction {
  add._(r'add'),
  change._(r'change'),
  reveal._(r'reveal'),
  share._(r'share'),
  unshare._(r'unshare'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const VaultAction._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [VaultAction] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static VaultAction? fromJson(dynamic value) => VaultActionTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [VaultAction]
  /// that were successfully decoded from the passed [JSON][json].
  static List<VaultAction> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultAction>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultAction.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [VaultAction] to String,
/// and [decode] dynamic data back to [VaultAction].
class VaultActionTypeTransformer {
  factory VaultActionTypeTransformer() => _instance ??= const VaultActionTypeTransformer._();

  const VaultActionTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(VaultAction data) => data._value;

  /// Returns the instance of [VaultAction] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  VaultAction? decode(dynamic data, {bool allowNull = true}) {
    if (data is VaultAction) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'add':
          return VaultAction.add;
        case r'change':
          return VaultAction.change;
        case r'reveal':
          return VaultAction.reveal;
        case r'share':
          return VaultAction.share;
        case r'unshare':
          return VaultAction.unshare;
        case r'unknown_default_open_api':
          return VaultAction.unknownDefaultOpenApi;
        default:
          return VaultAction.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static VaultActionTypeTransformer? _instance;
}
