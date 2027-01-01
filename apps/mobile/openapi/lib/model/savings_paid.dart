//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SavingsPaid {
  /// Returns a new [SavingsPaid] instance.
  SavingsPaid({
    required this.from,
    required this.to,
    required this.interest,
    required this.rate,
  });

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String from;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String to;

  /// Whole paise, so 12550 is ₹125.50.
  int interest;

  int rate;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SavingsPaid && other.from == from && other.to == to && other.interest == interest && other.rate == rate;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (from.hashCode) + (to.hashCode) + (interest.hashCode) + (rate.hashCode);

  @override
  String toString() => 'SavingsPaid[from=$from, to=$to, interest=$interest, rate=$rate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'from'] = this.from;

    json[r'to'] = this.to;

    json[r'interest'] = this.interest;

    json[r'rate'] = this.rate;
    return json;
  }

  /// Returns a new [SavingsPaid] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SavingsPaid? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'from'), 'Required key "SavingsPaid[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "SavingsPaid[from]" has a null value in JSON.');
        assert(json.containsKey(r'to'), 'Required key "SavingsPaid[to]" is missing from JSON.');
        assert(json[r'to'] != null, 'Required key "SavingsPaid[to]" has a null value in JSON.');
        assert(json.containsKey(r'interest'), 'Required key "SavingsPaid[interest]" is missing from JSON.');
        assert(json[r'interest'] != null, 'Required key "SavingsPaid[interest]" has a null value in JSON.');
        assert(json.containsKey(r'rate'), 'Required key "SavingsPaid[rate]" is missing from JSON.');
        assert(json[r'rate'] != null, 'Required key "SavingsPaid[rate]" has a null value in JSON.');
        return true;
      }());

      return SavingsPaid(
        from: mapValueOfType<String>(json, r'from')!,
        to: mapValueOfType<String>(json, r'to')!,
        interest: mapValueOfType<int>(json, r'interest')!,
        rate: mapValueOfType<int>(json, r'rate')!,
      );
    }
    return null;
  }

  static List<SavingsPaid> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SavingsPaid>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SavingsPaid.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SavingsPaid> mapFromJson(dynamic json) {
    final map = <String, SavingsPaid>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SavingsPaid.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SavingsPaid-objects as value to a dart map
  static Map<String, List<SavingsPaid>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SavingsPaid>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SavingsPaid.listFromJson(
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
    'interest',
    'rate',
  };
}
