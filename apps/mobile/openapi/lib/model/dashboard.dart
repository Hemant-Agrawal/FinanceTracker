//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Dashboard {
  /// Returns a new [Dashboard] instance.
  Dashboard({
    required this.id,
    required this.name,
    required this.version,
    required this.period,
    required this.spaceId,
    required this.width,
    required this.spacing,
    this.cards = const [],
  });

  String id;

  String name;

  /// Goes up with each change. Send it back when saving.
  int version;

  DashboardPeriod period;

  /// Empty for every space of the person.
  String? spaceId;

  DashboardWidth width;

  DashboardSpacing spacing;

  List<DashboardCard> cards;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Dashboard &&
          other.id == id &&
          other.name == name &&
          other.version == version &&
          other.period == period &&
          other.spaceId == spaceId &&
          other.width == width &&
          other.spacing == spacing &&
          _deepEquality.equals(other.cards, cards);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (name.hashCode) +
      (version.hashCode) +
      (period.hashCode) +
      (spaceId == null ? 0 : spaceId!.hashCode) +
      (width.hashCode) +
      (spacing.hashCode) +
      (cards.hashCode);

  @override
  String toString() =>
      'Dashboard[id=$id, name=$name, version=$version, period=$period, spaceId=$spaceId, width=$width, spacing=$spacing, cards=$cards]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'version'] = this.version;

    json[r'period'] = this.period;
    if (this.spaceId != null) {
      json[r'spaceId'] = this.spaceId;
    } else {
      json[r'spaceId'] = null;
    }

    json[r'width'] = this.width;

    json[r'spacing'] = this.spacing;

    json[r'cards'] = this.cards;
    return json;
  }

  /// Returns a new [Dashboard] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Dashboard? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Dashboard[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Dashboard[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Dashboard[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Dashboard[name]" has a null value in JSON.');
        assert(json.containsKey(r'version'), 'Required key "Dashboard[version]" is missing from JSON.');
        assert(json[r'version'] != null, 'Required key "Dashboard[version]" has a null value in JSON.');
        assert(json.containsKey(r'period'), 'Required key "Dashboard[period]" is missing from JSON.');
        assert(json[r'period'] != null, 'Required key "Dashboard[period]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Dashboard[spaceId]" is missing from JSON.');
        assert(json.containsKey(r'width'), 'Required key "Dashboard[width]" is missing from JSON.');
        assert(json[r'width'] != null, 'Required key "Dashboard[width]" has a null value in JSON.');
        assert(json.containsKey(r'spacing'), 'Required key "Dashboard[spacing]" is missing from JSON.');
        assert(json[r'spacing'] != null, 'Required key "Dashboard[spacing]" has a null value in JSON.');
        assert(json.containsKey(r'cards'), 'Required key "Dashboard[cards]" is missing from JSON.');
        assert(json[r'cards'] != null, 'Required key "Dashboard[cards]" has a null value in JSON.');
        return true;
      }());

      return Dashboard(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        version: mapValueOfType<int>(json, r'version')!,
        period: DashboardPeriod.fromJson(json[r'period'])!,
        spaceId: mapValueOfType<String>(json, r'spaceId'),
        width: DashboardWidth.fromJson(json[r'width'])!,
        spacing: DashboardSpacing.fromJson(json[r'spacing'])!,
        cards: DashboardCard.listFromJson(json[r'cards']),
      );
    }
    return null;
  }

  static List<Dashboard> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Dashboard>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Dashboard.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Dashboard> mapFromJson(dynamic json) {
    final map = <String, Dashboard>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Dashboard.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Dashboard-objects as value to a dart map
  static Map<String, List<Dashboard>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Dashboard>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Dashboard.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'name',
    'version',
    'period',
    'spaceId',
    'width',
    'spacing',
    'cards',
  };
}
