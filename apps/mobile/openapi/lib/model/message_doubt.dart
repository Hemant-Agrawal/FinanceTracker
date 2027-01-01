//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum MessageDoubt {
  sender._(r'sender'),
  repeat._(r'repeat'),
  large._(r'large'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const MessageDoubt._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [MessageDoubt] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static MessageDoubt? fromJson(dynamic value) => MessageDoubtTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [MessageDoubt]
  /// that were successfully decoded from the passed [JSON][json].
  static List<MessageDoubt> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MessageDoubt>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MessageDoubt.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [MessageDoubt] to String,
/// and [decode] dynamic data back to [MessageDoubt].
class MessageDoubtTypeTransformer {
  factory MessageDoubtTypeTransformer() => _instance ??= const MessageDoubtTypeTransformer._();

  const MessageDoubtTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(MessageDoubt data) => data._value;

  /// Returns the instance of [MessageDoubt] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  MessageDoubt? decode(dynamic data, {bool allowNull = true}) {
    if (data is MessageDoubt) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'sender':
          return MessageDoubt.sender;
        case r'repeat':
          return MessageDoubt.repeat;
        case r'large':
          return MessageDoubt.large;
        case r'unknown_default_open_api':
          return MessageDoubt.unknownDefaultOpenApi;
        default:
          return MessageDoubt.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static MessageDoubtTypeTransformer? _instance;
}
