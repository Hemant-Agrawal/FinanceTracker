//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum HandoverState {
  idle._(r'idle'),
  waiting._(r'waiting'),
  open._(r'open'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const HandoverState._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [HandoverState] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static HandoverState? fromJson(dynamic value) => HandoverStateTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [HandoverState]
  /// that were successfully decoded from the passed [JSON][json].
  static List<HandoverState> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverState>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverState.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [HandoverState] to String,
/// and [decode] dynamic data back to [HandoverState].
class HandoverStateTypeTransformer {
  factory HandoverStateTypeTransformer() => _instance ??= const HandoverStateTypeTransformer._();

  const HandoverStateTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(HandoverState data) => data._value;

  /// Returns the instance of [HandoverState] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  HandoverState? decode(dynamic data, {bool allowNull = true}) {
    if (data is HandoverState) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'idle':
          return HandoverState.idle;
        case r'waiting':
          return HandoverState.waiting;
        case r'open':
          return HandoverState.open;
        case r'unknown_default_open_api':
          return HandoverState.unknownDefaultOpenApi;
        default:
          return HandoverState.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static HandoverStateTypeTransformer? _instance;
}
