//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverCard {
  /// Returns a new [HandoverCard] instance.
  HandoverCard({
    required this.label,
    required this.ending,
    required this.network,
  });

  String label;

  String? ending;

  String? network;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverCard && other.label == label && other.ending == ending && other.network == network;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (label.hashCode) + (ending == null ? 0 : ending!.hashCode) + (network == null ? 0 : network!.hashCode);

  @override
  String toString() => 'HandoverCard[label=$label, ending=$ending, network=$network]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'label'] = this.label;
    if (this.ending != null) {
      json[r'ending'] = this.ending;
    } else {
      json[r'ending'] = null;
    }
    if (this.network != null) {
      json[r'network'] = this.network;
    } else {
      json[r'network'] = null;
    }
    return json;
  }

  /// Returns a new [HandoverCard] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverCard? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'label'), 'Required key "HandoverCard[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "HandoverCard[label]" has a null value in JSON.');
        assert(json.containsKey(r'ending'), 'Required key "HandoverCard[ending]" is missing from JSON.');
        assert(json.containsKey(r'network'), 'Required key "HandoverCard[network]" is missing from JSON.');
        return true;
      }());

      return HandoverCard(
        label: mapValueOfType<String>(json, r'label')!,
        ending: mapValueOfType<String>(json, r'ending'),
        network: mapValueOfType<String>(json, r'network'),
      );
    }
    return null;
  }

  static List<HandoverCard> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverCard>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverCard.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverCard> mapFromJson(dynamic json) {
    final map = <String, HandoverCard>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverCard.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverCard-objects as value to a dart map
  static Map<String, List<HandoverCard>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverCard>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverCard.listFromJson(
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
    'ending',
    'network',
  };
}
