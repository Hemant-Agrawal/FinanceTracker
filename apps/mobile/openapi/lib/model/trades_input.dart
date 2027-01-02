//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TradesInput {
  /// Returns a new [TradesInput] instance.
  TradesInput({
    this.accountId,
    this.newAccount,
    required this.text,
    this.mapping,
    this.extras = const [],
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

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  TradeMapping? mapping;

  List<StockExtraInput> extras;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TradesInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.text == text &&
          other.mapping == mapping &&
          _deepEquality.equals(other.extras, extras);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (text.hashCode) +
      (mapping == null ? 0 : mapping!.hashCode) +
      (extras.hashCode);

  @override
  String toString() =>
      'TradesInput[accountId=$accountId, newAccount=$newAccount, text=$text, mapping=$mapping, extras=$extras]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }

    json[r'text'] = this.text;
    if (this.mapping != null) {
      json[r'mapping'] = this.mapping;
    }

    json[r'extras'] = this.extras;
    return json;
  }

  /// Returns a new [TradesInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static TradesInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'text'), 'Required key "TradesInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "TradesInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'extras'), 'Required key "TradesInput[extras]" is missing from JSON.');
        assert(json[r'extras'] != null, 'Required key "TradesInput[extras]" has a null value in JSON.');
        return true;
      }());

      return TradesInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewPlaceInput.fromJson(json[r'newAccount']),
        text: mapValueOfType<String>(json, r'text')!,
        mapping: TradeMapping.fromJson(json[r'mapping']),
        extras: StockExtraInput.listFromJson(json[r'extras']),
      );
    }
    return null;
  }

  static List<TradesInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <TradesInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = TradesInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, TradesInput> mapFromJson(dynamic json) {
    final map = <String, TradesInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = TradesInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of TradesInput-objects as value to a dart map
  static Map<String, List<TradesInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<TradesInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = TradesInput.listFromJson(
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
    'extras',
  };
}
