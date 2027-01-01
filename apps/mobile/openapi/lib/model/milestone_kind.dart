//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

enum MilestoneKind {
  home._(r'home'),
  vehicle._(r'vehicle'),
  loan._(r'loan'),
  prepayment._(r'prepayment'),
  goal._(r'goal'),
  worth._(r'worth'),
  cardFee._(r'card_fee'),
  lounge._(r'lounge'),
  cardGoal._(r'card_goal'),
  unknownDefaultOpenApi._(r'unknown_default_open_api'),
  ;

  /// Instantiate a new enum with the provided value.
  const MilestoneKind._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [MilestoneKind] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static MilestoneKind? fromJson(dynamic value) => MilestoneKindTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [MilestoneKind]
  /// that were successfully decoded from the passed [JSON][json].
  static List<MilestoneKind> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MilestoneKind>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MilestoneKind.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [MilestoneKind] to String,
/// and [decode] dynamic data back to [MilestoneKind].
class MilestoneKindTypeTransformer {
  factory MilestoneKindTypeTransformer() => _instance ??= const MilestoneKindTypeTransformer._();

  const MilestoneKindTypeTransformer._();

  /// Encodes this enum as a value suitable for JSON.
  String encode(MilestoneKind data) => data._value;

  /// Returns the instance of [MilestoneKind] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  MilestoneKind? decode(dynamic data, {bool allowNull = true}) {
    if (data is MilestoneKind) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'home':
          return MilestoneKind.home;
        case r'vehicle':
          return MilestoneKind.vehicle;
        case r'loan':
          return MilestoneKind.loan;
        case r'prepayment':
          return MilestoneKind.prepayment;
        case r'goal':
          return MilestoneKind.goal;
        case r'worth':
          return MilestoneKind.worth;
        case r'card_fee':
          return MilestoneKind.cardFee;
        case r'lounge':
          return MilestoneKind.lounge;
        case r'card_goal':
          return MilestoneKind.cardGoal;
        case r'unknown_default_open_api':
          return MilestoneKind.unknownDefaultOpenApi;
        default:
          return MilestoneKind.unknownDefaultOpenApi;
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static MilestoneKindTypeTransformer? _instance;
}
