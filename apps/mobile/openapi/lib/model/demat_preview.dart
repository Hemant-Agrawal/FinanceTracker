//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DematPreview {
  /// Returns a new [DematPreview] instance.
  DematPreview({
    required this.date,
    this.items = const [],
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  List<DematItem> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is DematPreview && other.date == date && _deepEquality.equals(other.items, items);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (items.hashCode);

  @override
  String toString() => 'DematPreview[date=$date, items=$items]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'items'] = this.items;
    return json;
  }

  /// Returns a new [DematPreview] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DematPreview? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "DematPreview[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "DematPreview[date]" has a null value in JSON.');
        assert(json.containsKey(r'items'), 'Required key "DematPreview[items]" is missing from JSON.');
        assert(json[r'items'] != null, 'Required key "DematPreview[items]" has a null value in JSON.');
        return true;
      }());

      return DematPreview(
        date: mapValueOfType<String>(json, r'date')!,
        items: DematItem.listFromJson(json[r'items']),
      );
    }
    return null;
  }

  static List<DematPreview> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DematPreview>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DematPreview.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DematPreview> mapFromJson(dynamic json) {
    final map = <String, DematPreview>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DematPreview.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DematPreview-objects as value to a dart map
  static Map<String, List<DematPreview>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DematPreview>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DematPreview.listFromJson(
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
    'items',
  };
}
