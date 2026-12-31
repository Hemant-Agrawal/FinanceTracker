//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum NotificationCategory {
  security._(r'security'),
  people._(r'people'),
  backup._(r'backup'),
  bills._(r'bills'),
  approvals._(r'approvals'),
  updates._(r'updates'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const NotificationCategory._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [NotificationCategory] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static NotificationCategory? fromJson(dynamic value) => NotificationCategoryTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [NotificationCategory]
  /// that were successfully decoded from the passed [JSON][json].
  static List<NotificationCategory> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NotificationCategory>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NotificationCategory.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [NotificationCategory] to String,
/// and [decode] dynamic data back to [NotificationCategory].
class NotificationCategoryTypeTransformer {
  factory NotificationCategoryTypeTransformer() => _instance ??= const NotificationCategoryTypeTransformer._();

  const NotificationCategoryTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(NotificationCategory data) => data._value;

  /// Returns the instance of [NotificationCategory] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  NotificationCategory? decode(dynamic data, {bool allowNull = true}) {
    if (data is NotificationCategory) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'security':
          return NotificationCategory.security;
        case r'people':
          return NotificationCategory.people;
        case r'backup':
          return NotificationCategory.backup;
        case r'bills':
          return NotificationCategory.bills;
        case r'approvals':
          return NotificationCategory.approvals;
        case r'updates':
          return NotificationCategory.updates;
        case r'unknown_default_open_api':
          return NotificationCategory.unknownDefaultOpenApi;
        default:
          return NotificationCategory.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static NotificationCategoryTypeTransformer? _instance;
}
