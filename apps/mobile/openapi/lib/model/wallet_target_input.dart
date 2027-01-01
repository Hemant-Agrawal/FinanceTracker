//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WalletTargetInput {
  /// Returns a new [WalletTargetInput] instance.
  WalletTargetInput({
    this.accountId,
    this.create,
  });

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
  NewWalletAccountInput? create;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is WalletTargetInput && other.accountId == accountId && other.create == create;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) + (create == null ? 0 : create!.hashCode);

  @override
  String toString() => 'WalletTargetInput[accountId=$accountId, create=$create]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.create != null) {
      json[r'create'] = this.create;
    }
    return json;
  }

  /// Returns a new [WalletTargetInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WalletTargetInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return WalletTargetInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        create: NewWalletAccountInput.fromJson(json[r'create']),
      );
    }
    return null;
  }

  static List<WalletTargetInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WalletTargetInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WalletTargetInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WalletTargetInput> mapFromJson(dynamic json) {
    final map = <String, WalletTargetInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WalletTargetInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WalletTargetInput-objects as value to a dart map
  static Map<String, List<WalletTargetInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WalletTargetInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WalletTargetInput.listFromJson(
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
