//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradesImportInput {
  /// Returns a new [TradesImportInput] instance.
  TradesImportInput({
    this.accountId,
    this.newAccount,
    required this.text,
    required this.mapping,
    this.extras = const [],
    this.keys = const [],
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
  NewPlaceInput? newAccount;

  String text;

  TradeMapping mapping;

  List<StockExtraInput> extras;

  List<String> keys;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradesImportInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.text == text &&
          other.mapping == mapping &&
          _deepEquality.equals(other.extras, extras) &&
          _deepEquality.equals(other.keys, keys);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (text.hashCode) +
      (mapping.hashCode) +
      (extras.hashCode) +
      (keys.hashCode);

  @override
  String toString() =>
      'TradesImportInput[accountId=$accountId, newAccount=$newAccount, text=$text, mapping=$mapping, extras=$extras, keys=$keys]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }

    json[r'text'] = this.text;

    json[r'mapping'] = this.mapping;

    json[r'extras'] = this.extras;

    json[r'keys'] = this.keys;
    return json;
  }

  /// Returns a new [TradesImportInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradesImportInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'text'), 'Required key "TradesImportInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "TradesImportInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'mapping'), 'Required key "TradesImportInput[mapping]" is missing from JSON.');
        assert(json[r'mapping'] != null, 'Required key "TradesImportInput[mapping]" has a null value in JSON.');
        assert(json.containsKey(r'extras'), 'Required key "TradesImportInput[extras]" is missing from JSON.');
        assert(json[r'extras'] != null, 'Required key "TradesImportInput[extras]" has a null value in JSON.');
        assert(json.containsKey(r'keys'), 'Required key "TradesImportInput[keys]" is missing from JSON.');
        assert(json[r'keys'] != null, 'Required key "TradesImportInput[keys]" has a null value in JSON.');
        return true;
      }());

      return TradesImportInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewPlaceInput.fromJson(json[r'newAccount']),
        text: mapValueOfType<String>(json, r'text')!,
        mapping: TradeMapping.fromJson(json[r'mapping'])!,
        extras: StockExtraInput.listFromJson(json[r'extras']),
        keys: json[r'keys'] is Iterable ? (json[r'keys'] as Iterable).cast<String>().toList(growable: false) : const [],
      );
    }
    return null;
  }

  static List<TradesImportInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradesImportInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradesImportInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradesImportInput> mapFromJson(dynamic json) {
    final map = <String, TradesImportInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradesImportInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradesImportInput-objects as value to a dart map
  static Map<String, List<TradesImportInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradesImportInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradesImportInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'text',
    'mapping',
    'extras',
    'keys',
  };
}
