//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerCountInput {
  /// Returns a new [BrokerCountInput] instance.
  BrokerCountInput({
    required this.date,
    this.holdings = const [],
    this.leftOut = const [],
  });

  String date;

  List<BrokerHoldingInput> holdings;

  List<String> leftOut;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BrokerCountInput &&
          other.date == date &&
          _deepEquality.equals(other.holdings, holdings) &&
          _deepEquality.equals(other.leftOut, leftOut);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (holdings.hashCode) + (leftOut.hashCode);

  @override
  String toString() => 'BrokerCountInput[date=$date, holdings=$holdings, leftOut=$leftOut]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'holdings'] = this.holdings;

    json[r'leftOut'] = this.leftOut;
    return json;
  }

  /// Returns a new [BrokerCountInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerCountInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "BrokerCountInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "BrokerCountInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'holdings'), 'Required key "BrokerCountInput[holdings]" is missing from JSON.');
        assert(json[r'holdings'] != null, 'Required key "BrokerCountInput[holdings]" has a null value in JSON.');
        assert(json.containsKey(r'leftOut'), 'Required key "BrokerCountInput[leftOut]" is missing from JSON.');
        assert(json[r'leftOut'] != null, 'Required key "BrokerCountInput[leftOut]" has a null value in JSON.');
        return true;
      }());

      return BrokerCountInput(
        date: mapValueOfType<String>(json, r'date')!,
        holdings: BrokerHoldingInput.listFromJson(json[r'holdings']),
        leftOut: json[r'leftOut'] is Iterable
            ? (json[r'leftOut'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<BrokerCountInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerCountInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerCountInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerCountInput> mapFromJson(dynamic json) {
    final map = <String, BrokerCountInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerCountInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerCountInput-objects as value to a dart map
  static Map<String, List<BrokerCountInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerCountInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerCountInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'holdings',
    'leftOut',
  };
}
