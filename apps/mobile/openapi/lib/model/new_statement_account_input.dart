//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewStatementAccountInput {
  /// Returns a new [NewStatementAccountInput] instance.
  NewStatementAccountInput({
    required this.spaceId,
    required this.name,
    required this.kind,
    this.balance,
  });

  String spaceId;

  String name;

  StatementAccountKind kind;

  /// Minimum value: -1000000000000
  /// Maximum value: 1000000000000
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewStatementAccountInput &&
          other.spaceId == spaceId &&
          other.name == name &&
          other.kind == kind &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (name.hashCode) + (kind.hashCode) + (balance == null ? 0 : balance!.hashCode);

  @override
  String toString() => 'NewStatementAccountInput[spaceId=$spaceId, name=$name, kind=$kind, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;
    if (this.balance != null) {
      json[r'balance'] = this.balance;
    }
    return json;
  }

  /// Returns a new [NewStatementAccountInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewStatementAccountInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "NewStatementAccountInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "NewStatementAccountInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "NewStatementAccountInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "NewStatementAccountInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "NewStatementAccountInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "NewStatementAccountInput[kind]" has a null value in JSON.');
        return true;
      }());

      return NewStatementAccountInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: StatementAccountKind.fromJson(json[r'kind'])!,
        balance: mapValueOfType<int>(json, r'balance'),
      );
    }
    return null;
  }

  static List<NewStatementAccountInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewStatementAccountInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewStatementAccountInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewStatementAccountInput> mapFromJson(dynamic json) {
    final map = <String, NewStatementAccountInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewStatementAccountInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewStatementAccountInput-objects as value to a dart map
  static Map<String, List<NewStatementAccountInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewStatementAccountInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewStatementAccountInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spaceId',
    'name',
    'kind',
  };
}
