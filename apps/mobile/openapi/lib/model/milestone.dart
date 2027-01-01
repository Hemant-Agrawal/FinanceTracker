//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Milestone {
  /// Returns a new [Milestone] instance.
  Milestone({
    required this.kind,
    required this.date,
    required this.name,
    this.detail,
    required this.amount,
  });

  MilestoneKind kind;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Of the home, loan, goal or card. Empty for net worth.
  String name;

  /// What the card gives.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? detail;

  /// Whole paise, so 12550 is ₹125.50.
  int? amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Milestone &&
          other.kind == kind &&
          other.date == date &&
          other.name == name &&
          other.detail == detail &&
          other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) +
      (date.hashCode) +
      (name.hashCode) +
      (detail == null ? 0 : detail!.hashCode) +
      (amount == null ? 0 : amount!.hashCode);

  @override
  String toString() => 'Milestone[kind=$kind, date=$date, name=$name, detail=$detail, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'kind'] = this.kind;

    json[r'date'] = this.date;

    json[r'name'] = this.name;
    if (this.detail != null) {
      json[r'detail'] = this.detail;
    }
    if (this.amount != null) {
      json[r'amount'] = this.amount;
    } else {
      json[r'amount'] = null;
    }
    return json;
  }

  /// Returns a new [Milestone] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Milestone? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "Milestone[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Milestone[kind]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "Milestone[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "Milestone[date]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Milestone[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Milestone[name]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "Milestone[amount]" is missing from JSON.');
        return true;
      }());

      return Milestone(
        kind: MilestoneKind.fromJson(json[r'kind'])!,
        date: mapValueOfType<String>(json, r'date')!,
        name: mapValueOfType<String>(json, r'name')!,
        detail: mapValueOfType<String>(json, r'detail'),
        amount: mapValueOfType<int>(json, r'amount'),
      );
    }
    return null;
  }

  static List<Milestone> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Milestone>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Milestone.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Milestone> mapFromJson(dynamic json) {
    final map = <String, Milestone>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Milestone.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Milestone-objects as value to a dart map
  static Map<String, List<Milestone>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Milestone>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Milestone.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'kind',
    'date',
    'name',
    'amount',
  };
}
