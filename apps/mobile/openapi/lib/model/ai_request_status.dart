//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum AiRequestStatus {
  pending._(r'pending'),
  done._(r'done'),
  approved._(r'approved'),
  rejected._(r'rejected'),
  undone._(r'undone'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const AiRequestStatus._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [AiRequestStatus] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static AiRequestStatus? fromJson(dynamic value) => AiRequestStatusTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [AiRequestStatus]
  /// that were successfully decoded from the passed [JSON][json].
  static List<AiRequestStatus> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiRequestStatus>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiRequestStatus.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [AiRequestStatus] to String,
/// and [decode] dynamic data back to [AiRequestStatus].
class AiRequestStatusTypeTransformer {
  factory AiRequestStatusTypeTransformer() => _instance ??= const AiRequestStatusTypeTransformer._();

  const AiRequestStatusTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(AiRequestStatus data) => data._value;

  /// Returns the instance of [AiRequestStatus] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  AiRequestStatus? decode(dynamic data, {bool allowNull = true}) {
    if (data is AiRequestStatus) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'pending':
          return AiRequestStatus.pending;
        case r'done':
          return AiRequestStatus.done;
        case r'approved':
          return AiRequestStatus.approved;
        case r'rejected':
          return AiRequestStatus.rejected;
        case r'undone':
          return AiRequestStatus.undone;
        case r'unknown_default_open_api':
          return AiRequestStatus.unknownDefaultOpenApi;
        default:
          return AiRequestStatus.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static AiRequestStatusTypeTransformer? _instance;
}
