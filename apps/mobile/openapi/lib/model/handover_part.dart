//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverPart {
  /// Returns a new [HandoverPart] instance.
  HandoverPart({
    required this.name,
    required this.amount,
  });

  String name;

  /// Whole paise, so 12550 is ₹125.50.
  int? amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is HandoverPart && other.name == name && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (amount == null ? 0 : amount!.hashCode);

  @override
  String toString() => 'HandoverPart[name=$name, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    return json;
  }

  /// Returns a new [HandoverPart] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverPart? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "HandoverPart[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "HandoverPart[name]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "HandoverPart[amount]" is missing from JSON.');
        return true;
      }());

      return HandoverPart(
        name: mapValueOfType<String>(json, r'name')!,
        amount: mapValueOfType<int>(json, r'amount'),
      );
    }
    return null;
  }

  static List<HandoverPart> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverPart>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverPart.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverPart> mapFromJson(dynamic json) {
    final map = <String, HandoverPart>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverPart.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverPart-objects as value to a dart map
  static Map<String, List<HandoverPart>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverPart>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverPart.listFromJson(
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
    'amount',
  };
}
