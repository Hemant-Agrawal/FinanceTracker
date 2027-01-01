//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Handover {
  /// Returns a new [Handover] instance.
  Handover({
    required this.letter,
    required this.showAmounts,
    required this.checkedAt,
    this.items = const [],
    this.trustees = const [],
    this.from = const [],
  });

  String letter;

  bool showAmounts;

  /// Empty until something was saved.
  String? checkedAt;

  List<HandoverItem> items;

  List<HandoverTrustee> trustees;

  /// Who trusts this person with theirs.
  List<HandoverFrom> from;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Handover &&
          other.letter == letter &&
          other.showAmounts == showAmounts &&
          other.checkedAt == checkedAt &&
          _deepEquality.equals(other.items, items) &&
          _deepEquality.equals(other.trustees, trustees) &&
          _deepEquality.equals(other.from, from);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (letter.hashCode) +
      (showAmounts.hashCode) +
      (checkedAt == null ? 0 : checkedAt!.hashCode) +
      (items.hashCode) +
      (trustees.hashCode) +
      (from.hashCode);

  @override
  String toString() =>
      'Handover[letter=$letter, showAmounts=$showAmounts, checkedAt=$checkedAt, items=$items, trustees=$trustees, from=$from]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'letter'] = this.letter;

    json[r'showAmounts'] = this.showAmounts;
    if (this.checkedAt != null) {
      json[r'checkedAt'] = this.checkedAt;
    } else {
      json[r'checkedAt'] = null;
    }

    json[r'items'] = this.items;

    json[r'trustees'] = this.trustees;

    json[r'from'] = this.from;
    return json;
  }

  /// Returns a new [Handover] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Handover? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'letter'), 'Required key "Handover[letter]" is missing from JSON.');
        assert(json[r'letter'] != null, 'Required key "Handover[letter]" has a null value in JSON.');
        assert(json.containsKey(r'showAmounts'), 'Required key "Handover[showAmounts]" is missing from JSON.');
        assert(json[r'showAmounts'] != null, 'Required key "Handover[showAmounts]" has a null value in JSON.');
        assert(json.containsKey(r'checkedAt'), 'Required key "Handover[checkedAt]" is missing from JSON.');
        assert(json.containsKey(r'items'), 'Required key "Handover[items]" is missing from JSON.');
        assert(json[r'items'] != null, 'Required key "Handover[items]" has a null value in JSON.');
        assert(json.containsKey(r'trustees'), 'Required key "Handover[trustees]" is missing from JSON.');
        assert(json[r'trustees'] != null, 'Required key "Handover[trustees]" has a null value in JSON.');
        assert(json.containsKey(r'from'), 'Required key "Handover[from]" is missing from JSON.');
        assert(json[r'from'] != null, 'Required key "Handover[from]" has a null value in JSON.');
        return true;
      }());

      return Handover(
        letter: mapValueOfType<String>(json, r'letter')!,
        showAmounts: mapValueOfType<bool>(json, r'showAmounts')!,
        checkedAt: mapValueOfType<String>(json, r'checkedAt'),
        items: HandoverItem.listFromJson(json[r'items']),
        trustees: HandoverTrustee.listFromJson(json[r'trustees']),
        from: HandoverFrom.listFromJson(json[r'from']),
      );
    }
    return null;
  }

  static List<Handover> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Handover>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Handover.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Handover> mapFromJson(dynamic json) {
    final map = <String, Handover>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Handover.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Handover-objects as value to a dart map
  static Map<String, List<Handover>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Handover>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Handover.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'letter',
    'showAmounts',
    'checkedAt',
    'items',
    'trustees',
    'from',
  };
}
