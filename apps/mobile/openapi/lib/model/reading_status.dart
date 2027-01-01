//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ReadingStatus {
  imported._(r'imported'),
  held._(r'held'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ReadingStatus._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ReadingStatus] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ReadingStatus? fromJson(dynamic value) => ReadingStatusTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ReadingStatus]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ReadingStatus> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReadingStatus>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReadingStatus.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ReadingStatus] to String,
/// and [decode] dynamic data back to [ReadingStatus].
class ReadingStatusTypeTransformer {
  factory ReadingStatusTypeTransformer() => _instance ??= const ReadingStatusTypeTransformer._();

  const ReadingStatusTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ReadingStatus data) => data._value;

  /// Returns the instance of [ReadingStatus] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ReadingStatus? decode(dynamic data, {bool allowNull = true}) {
    if (data is ReadingStatus) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'imported':
          return ReadingStatus.imported;
        case r'held':
          return ReadingStatus.held;
        case r'unknown_default_open_api':
          return ReadingStatus.unknownDefaultOpenApi;
        default:
          return ReadingStatus.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ReadingStatusTypeTransformer? _instance;
}
