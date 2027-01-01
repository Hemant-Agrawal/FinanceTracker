//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ExpiringPoints {
  /// Returns a new [ExpiringPoints] instance.
  ExpiringPoints({
    required this.amount,
    required this.on_,
  });

  int amount;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String on_;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is ExpiringPoints && other.amount == amount && other.on_ == on_;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (amount.hashCode) + (on_.hashCode);

  @override
  String toString() => 'ExpiringPoints[amount=$amount, on_=$on_]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'amount'] = this.amount;

    json[r'on'] = this.on_;
    return json;
  }

  /// Returns a new [ExpiringPoints] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ExpiringPoints? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'amount'), 'Required key "ExpiringPoints[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ExpiringPoints[amount]" has a null value in JSON.');
        assert(json.containsKey(r'on'), 'Required key "ExpiringPoints[on]" is missing from JSON.');
        assert(json[r'on'] != null, 'Required key "ExpiringPoints[on]" has a null value in JSON.');
        return true;
      }());

      return ExpiringPoints(
        amount: mapValueOfType<int>(json, r'amount')!,
        on_: mapValueOfType<String>(json, r'on')!,
      );
    }
    return null;
  }

  static List<ExpiringPoints> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ExpiringPoints>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ExpiringPoints.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ExpiringPoints> mapFromJson(dynamic json) {
    final map = <String, ExpiringPoints>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ExpiringPoints.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ExpiringPoints-objects as value to a dart map
  static Map<String, List<ExpiringPoints>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ExpiringPoints>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ExpiringPoints.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'amount',
    'on',
  };
}
