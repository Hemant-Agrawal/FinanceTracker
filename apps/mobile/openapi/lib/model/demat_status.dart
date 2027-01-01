//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum DematStatus {
  new_._(r'new'),
  same._(r'same'),
  changed._(r'changed'),
  differs._(r'differs'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const DematStatus._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [DematStatus] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static DematStatus? fromJson(dynamic value) => DematStatusTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [DematStatus]
  /// that were successfully decoded from the passed [JSON][json].
  static List<DematStatus> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematStatus>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematStatus.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [DematStatus] to String,
/// and [decode] dynamic data back to [DematStatus].
class DematStatusTypeTransformer {
  factory DematStatusTypeTransformer() => _instance ??= const DematStatusTypeTransformer._();

  const DematStatusTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(DematStatus data) => data._value;

  /// Returns the instance of [DematStatus] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  DematStatus? decode(dynamic data, {bool allowNull = true}) {
    if (data is DematStatus) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'new':
          return DematStatus.new_;
        case r'same':
          return DematStatus.same;
        case r'changed':
          return DematStatus.changed;
        case r'differs':
          return DematStatus.differs;
        case r'unknown_default_open_api':
          return DematStatus.unknownDefaultOpenApi;
        default:
          return DematStatus.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static DematStatusTypeTransformer? _instance;
}
