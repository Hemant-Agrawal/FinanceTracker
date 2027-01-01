//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum GmailProblem {
  ended._(r'ended'),
  unreachable._(r'unreachable'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const GmailProblem._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [GmailProblem] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static GmailProblem? fromJson(dynamic value) => GmailProblemTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [GmailProblem]
  /// that were successfully decoded from the passed [JSON][json].
  static List<GmailProblem> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GmailProblem>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GmailProblem.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [GmailProblem] to String,
/// and [decode] dynamic data back to [GmailProblem].
class GmailProblemTypeTransformer {
  factory GmailProblemTypeTransformer() => _instance ??= const GmailProblemTypeTransformer._();

  const GmailProblemTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(GmailProblem data) => data._value;

  /// Returns the instance of [GmailProblem] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  GmailProblem? decode(dynamic data, {bool allowNull = true}) {
    if (data is GmailProblem) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'ended':
          return GmailProblem.ended;
        case r'unreachable':
          return GmailProblem.unreachable;
        case r'unknown_default_open_api':
          return GmailProblem.unknownDefaultOpenApi;
        default:
          return GmailProblem.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static GmailProblemTypeTransformer? _instance;
}
