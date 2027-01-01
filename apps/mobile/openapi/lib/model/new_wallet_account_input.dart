//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewWalletAccountInput {
  /// Returns a new [NewWalletAccountInput] instance.
  NewWalletAccountInput({
    required this.name,
    required this.kind,
    required this.balance,
    this.rate,
  });

  String name;

  NewWalletKind kind;

  /// Minimum value: -1000000000000
  /// Maximum value: 1000000000000
  int balance;

  /// Minimum value: 0
  /// Maximum value: 100000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? rate;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewWalletAccountInput &&
          other.name == name &&
          other.kind == kind &&
          other.balance == balance &&
          other.rate == rate;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (kind.hashCode) + (balance.hashCode) + (rate == null ? 0 : rate!.hashCode);

  @override
  String toString() => 'NewWalletAccountInput[name=$name, kind=$kind, balance=$balance, rate=$rate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'balance'] = this.balance;
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    }
    return json;
  }

  /// Returns a new [NewWalletAccountInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewWalletAccountInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "NewWalletAccountInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "NewWalletAccountInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "NewWalletAccountInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "NewWalletAccountInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "NewWalletAccountInput[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "NewWalletAccountInput[balance]" has a null value in JSON.');
        return true;
      }());

      return NewWalletAccountInput(
        name: mapValueOfType<String>(json, r'name')!,
        kind: NewWalletKind.fromJson(json[r'kind'])!,
        balance: mapValueOfType<int>(json, r'balance')!,
        rate: mapValueOfType<int>(json, r'rate'),
      );
    }
    return null;
  }

  static List<NewWalletAccountInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewWalletAccountInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewWalletAccountInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewWalletAccountInput> mapFromJson(dynamic json) {
    final map = <String, NewWalletAccountInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewWalletAccountInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewWalletAccountInput-objects as value to a dart map
  static Map<String, List<NewWalletAccountInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewWalletAccountInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewWalletAccountInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
    'kind',
    'balance',
  };
}
