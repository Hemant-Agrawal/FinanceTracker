//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class VaultInput {
  /// Returns a new [VaultInput] instance.
  VaultInput({
    required this.label,
    required this.accountId,
    required this.fields,
    required this.kind,
    this.cardType,
  });

  String label;

  String? accountId;

  VaultFieldsInput fields;

  /// One of account, card.
  String kind;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  CardType? cardType;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VaultInput &&
          other.label == label &&
          other.accountId == accountId &&
          other.fields == fields &&
          other.kind == kind &&
          other.cardType == cardType;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (label.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode) +
      (fields.hashCode) +
      (kind.hashCode) +
      (cardType == null ? 0 : cardType!.hashCode);

  @override
  String toString() => 'VaultInput[label=$label, accountId=$accountId, fields=$fields, kind=$kind, cardType=$cardType]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'label'] = this.label;
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }

    json[r'fields'] = this.fields;

    json[r'kind'] = this.kind;
    if (this.cardType != null) {
      json[r'cardType'] = this.cardType;
    }
    return json;
  }

  /// Returns a new [VaultInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static VaultInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'label'), 'Required key "VaultInput[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "VaultInput[label]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "VaultInput[accountId]" is missing from JSON.');
        assert(json.containsKey(r'fields'), 'Required key "VaultInput[fields]" is missing from JSON.');
        assert(json[r'fields'] != null, 'Required key "VaultInput[fields]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "VaultInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "VaultInput[kind]" has a null value in JSON.');
        return true;
      }());

      return VaultInput(
        label: mapValueOfType<String>(json, r'label')!,
        accountId: mapValueOfType<String>(json, r'accountId'),
        fields: VaultFieldsInput.fromJson(json[r'fields'])!,
        kind: mapValueOfType<String>(json, r'kind')!,
        cardType: CardType.fromJson(json[r'cardType']),
      );
    }
    return null;
  }

  static List<VaultInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <VaultInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = VaultInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, VaultInput> mapFromJson(dynamic json) {
    final map = <String, VaultInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = VaultInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of VaultInput-objects as value to a dart map
  static Map<String, List<VaultInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<VaultInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = VaultInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'label',
    'accountId',
    'fields',
    'kind',
  };
}
