//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CasPreview {
  /// Returns a new [CasPreview] instance.
  CasPreview({
    required this.from,
    required this.to,
    this.schemes = const [],
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  List<CasScheme> schemes;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CasPreview && other.from == from && other.to == to && _deepEquality.equals(other.schemes, schemes);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) + (to.hashCode) + (schemes.hashCode);

  @override
  String toString() => 'CasPreview[from=$from, to=$to, schemes=$schemes]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'schemes'] = this.schemes;
    return json;
  }

  /// Returns a new [CasPreview] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CasPreview? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "CasPreview[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "CasPreview[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "CasPreview[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "CasPreview[to]" has a null value in JSON.');
        assert(json.containsKey(r'schemes'), 'Required key "CasPreview[schemes]" is missing from JSON.');
        assert(json[r'schemes'] != null, 'Required key "CasPreview[schemes]" has a null value in JSON.');
        return true;
      }());

      return CasPreview(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        schemes: CasScheme.listFromJson(json[r'schemes']),
      );
    }
    return null;
  }

  static List<CasPreview> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CasPreview>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CasPreview.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CasPreview> mapFromJson(dynamic json) {
    final map = <String, CasPreview>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CasPreview.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CasPreview-objects as value to a dart map
  static Map<String, List<CasPreview>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CasPreview>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CasPreview.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'from',
    'to',
    'schemes',
  };
}
