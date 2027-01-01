//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum GroupKind {
  group._(r'group'),
  family._(r'family'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const GroupKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [GroupKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static GroupKind? fromJson(dynamic value) => GroupKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [GroupKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<GroupKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GroupKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GroupKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [GroupKind] to String,
/// and [decode] dynamic data back to [GroupKind].
class GroupKindTypeTransformer {
  factory GroupKindTypeTransformer() => _instance ??= const GroupKindTypeTransformer._();

  const GroupKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(GroupKind data) => data._value;

  /// Returns the instance of [GroupKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  GroupKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is GroupKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'group':
          return GroupKind.group;
        case r'family':
          return GroupKind.family;
        case r'unknown_default_open_api':
          return GroupKind.unknownDefaultOpenApi;
        default:
          return GroupKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static GroupKindTypeTransformer? _instance;
}
