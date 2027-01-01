//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum ImportStatus {
  new_._(r'new'),
  imported._(r'imported'),
  similar._(r'similar'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const ImportStatus._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [ImportStatus] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static ImportStatus? fromJson(dynamic value) => ImportStatusTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [ImportStatus]
  /// that were successfully decoded from the passed [JSON][json].
  static List<ImportStatus> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportStatus>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportStatus.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [ImportStatus] to String,
/// and [decode] dynamic data back to [ImportStatus].
class ImportStatusTypeTransformer {
  factory ImportStatusTypeTransformer() => _instance ??= const ImportStatusTypeTransformer._();

  const ImportStatusTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(ImportStatus data) => data._value;

  /// Returns the instance of [ImportStatus] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  ImportStatus? decode(dynamic data, {bool allowNull = true}) {
    if (data is ImportStatus) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'new':
          return ImportStatus.new_;
        case r'imported':
          return ImportStatus.imported;
        case r'similar':
          return ImportStatus.similar;
        case r'unknown_default_open_api':
          return ImportStatus.unknownDefaultOpenApi;
        default:
          return ImportStatus.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static ImportStatusTypeTransformer? _instance;
}
