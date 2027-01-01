//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandTarget {
  /// Returns a new [HandTarget] instance.
  HandTarget({
    this.holdingId,
    this.accountId,
    this.newAccount,
    this.symbol,
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? holdingId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? accountId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  NewPlaceInput? newAccount;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? symbol;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandTarget &&
          other.holdingId == holdingId &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.symbol == symbol;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (holdingId == null ? 0 : holdingId!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (symbol == null ? 0 : symbol!.hashCode);

  @override
  String toString() => 'HandTarget[holdingId=$holdingId, accountId=$accountId, newAccount=$newAccount, symbol=$symbol]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.holdingId != null) {
      json[r'holdingId'] = this.holdingId;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }
    if (this.symbol != null) {
      json[r'symbol'] = this.symbol;
    }
    return json;
  }

  /// Returns a new [HandTarget] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandTarget? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return HandTarget(
        holdingId: mapValueOfType<String>(json, r'holdingId'),
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewPlaceInput.fromJson(json[r'newAccount']),
        symbol: mapValueOfType<String>(json, r'symbol'),
      );
    }
    return null;
  }

  static List<HandTarget> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandTarget>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandTarget.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandTarget> mapFromJson(dynamic json) {
    final map = <String, HandTarget>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandTarget.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandTarget-objects as value to a dart map
  static Map<String, List<HandTarget>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandTarget>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandTarget.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
