//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class DashboardInput {
  /// Returns a new [DashboardInput] instance.
  DashboardInput({
    required this.name,
    this.period = DashboardPeriod.thisMonth,
    this.spaceId,
    this.width = DashboardWidth.wide,
    this.spacing = DashboardSpacing.normal,
    this.cards = const [],
  });

  String name;

  DashboardPeriod period;

  String? spaceId;

  DashboardWidth width;

  DashboardSpacing spacing;

  List<DashboardCardInput> cards;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DashboardInput &&
          other.name == name &&
          other.period == period &&
          other.spaceId == spaceId &&
          other.width == width &&
          other.spacing == spacing &&
          _deepEquality.equals(other.cards, cards);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) +
      (period.hashCode) +
      (spaceId == null ? 0 : spaceId!.hashCode) +
      (width.hashCode) +
      (spacing.hashCode) +
      (cards.hashCode);

  @override
  String toString() =>
      'DashboardInput[name=$name, period=$period, spaceId=$spaceId, width=$width, spacing=$spacing, cards=$cards]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'period'] = this.period;
    if (this.spaceId != null) {
      json[r'spaceId'] = this.spaceId;
    }

    json[r'width'] = this.width;

    json[r'spacing'] = this.spacing;

    json[r'cards'] = this.cards;
    return json;
  }

  /// Returns a new [DashboardInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DashboardInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "DashboardInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "DashboardInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'cards'), 'Required key "DashboardInput[cards]" is missing from JSON.');
        assert(json[r'cards'] != null, 'Required key "DashboardInput[cards]" has a null value in JSON.');
        return true;
      }());

      return DashboardInput(
        name: mapValueOfType<String>(json, r'name')!,
        period: DashboardPeriod.fromJson(json[r'period']) ?? DashboardPeriod.thisMonth,
        spaceId: mapValueOfType<String>(json, r'spaceId'),
        width: DashboardWidth.fromJson(json[r'width']) ?? DashboardWidth.wide,
        spacing: DashboardSpacing.fromJson(json[r'spacing']) ?? DashboardSpacing.normal,
        cards: DashboardCardInput.listFromJson(json[r'cards']),
      );
    }
    return null;
  }

  static List<DashboardInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <DashboardInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DashboardInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DashboardInput> mapFromJson(dynamic json) {
    final map = <String, DashboardInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DashboardInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DashboardInput-objects as value to a dart map
  static Map<String, List<DashboardInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<DashboardInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DashboardInput.listFromJson(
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
    'cards',
  };
}
