//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerInput {
  /// Returns a new [BrokerInput] instance.
  BrokerInput({
    required this.broker,
    this.accountId,
    this.newAccount,
    this.key,
    this.secret,
  });

  /// One of zerodha, upstox, groww, indmoney.
  String broker;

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
  String? key;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? secret;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BrokerInput &&
          other.broker == broker &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.key == key &&
          other.secret == secret;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (broker.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (key == null ? 0 : key!.hashCode) +
      (secret == null ? 0 : secret!.hashCode);

  @override
  String toString() =>
      'BrokerInput[broker=$broker, accountId=$accountId, newAccount=$newAccount, key=$key, secret=$secret]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'broker'] = this.broker;
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }
    if (this.key != null) {
      json[r'key'] = this.key;
    }
    if (this.secret != null) {
      json[r'secret'] = this.secret;
    }
    return json;
  }

  /// Returns a new [BrokerInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'broker'), 'Required key "BrokerInput[broker]" is missing from JSON.');
        assert(json[r'broker'] != null, 'Required key "BrokerInput[broker]" has a null value in JSON.');
        return true;
      }());

      return BrokerInput(
        broker: mapValueOfType<String>(json, r'broker')!,
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewPlaceInput.fromJson(json[r'newAccount']),
        key: mapValueOfType<String>(json, r'key'),
        secret: mapValueOfType<String>(json, r'secret'),
      );
    }
    return null;
  }

  static List<BrokerInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerInput> mapFromJson(dynamic json) {
    final map = <String, BrokerInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerInput-objects as value to a dart map
  static Map<String, List<BrokerInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'broker',
  };
}
