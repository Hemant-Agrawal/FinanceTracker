//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SavedDashboardInput {
  /// Returns a new [SavedDashboardInput] instance.
  SavedDashboardInput({
    required this.name,
    this.period = DashboardPeriod.thisMonth,
    this.spaceId,
    this.width = DashboardWidth.wide,
    this.spacing = DashboardSpacing.normal,
    this.cards = const [],
    required this.version,
  });

  String name;

  DashboardPeriod period;

  String? spaceId;

  DashboardWidth width;

  DashboardSpacing spacing;

  List<DashboardCardInput> cards;

  /// Minimum value: 1
  int version;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SavedDashboardInput &&
          other.name == name &&
          other.period == period &&
          other.spaceId == spaceId &&
          other.width == width &&
          other.spacing == spacing &&
          _deepEquality.equals(other.cards, cards) &&
          other.version == version;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) +
      (period.hashCode) +
      (spaceId == null ? 0 : spaceId!.hashCode) +
      (width.hashCode) +
      (spacing.hashCode) +
      (cards.hashCode) +
      (version.hashCode);

  @override
  String toString() =>
      'SavedDashboardInput[name=$name, period=$period, spaceId=$spaceId, width=$width, spacing=$spacing, cards=$cards, version=$version]';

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

    json[r'version'] = this.version;
    return json;
  }

  /// Returns a new [SavedDashboardInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SavedDashboardInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "SavedDashboardInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "SavedDashboardInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'cards'), 'Required key "SavedDashboardInput[cards]" is missing from JSON.');
        assert(json[r'cards'] != null, 'Required key "SavedDashboardInput[cards]" has a null value in JSON.');
        assert(json.containsKey(r'version'), 'Required key "SavedDashboardInput[version]" is missing from JSON.');
        assert(json[r'version'] != null, 'Required key "SavedDashboardInput[version]" has a null value in JSON.');
        return true;
      }());

      return SavedDashboardInput(
        name: mapValueOfType<String>(json, r'name')!,
        period: DashboardPeriod.fromJson(json[r'period']) ?? DashboardPeriod.thisMonth,
        spaceId: mapValueOfType<String>(json, r'spaceId'),
        width: DashboardWidth.fromJson(json[r'width']) ?? DashboardWidth.wide,
        spacing: DashboardSpacing.fromJson(json[r'spacing']) ?? DashboardSpacing.normal,
        cards: DashboardCardInput.listFromJson(json[r'cards']),
        version: mapValueOfType<int>(json, r'version')!,
      );
    }
    return null;
  }

  static List<SavedDashboardInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SavedDashboardInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SavedDashboardInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SavedDashboardInput> mapFromJson(dynamic json) {
    final map = <String, SavedDashboardInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SavedDashboardInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SavedDashboardInput-objects as value to a dart map
  static Map<String, List<SavedDashboardInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SavedDashboardInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SavedDashboardInput.listFromJson(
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
    'version',
  };
}
