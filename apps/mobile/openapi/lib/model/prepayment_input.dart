//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PrepaymentInput {
  /// Returns a new [PrepaymentInput] instance.
  PrepaymentInput({
    required this.today,
    required this.once,
    required this.afterMonths,
    required this.monthly,
    required this.keep,
    required this.feeRate,
  });

  String today;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int once;

  /// Minimum value: 0
  /// Maximum value: 599
  int afterMonths;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int monthly;

  PrepaymentKeep keep;

  /// Minimum value: 0
  /// Maximum value: 1000
  int feeRate;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PrepaymentInput &&
          other.today == today &&
          other.once == once &&
          other.afterMonths == afterMonths &&
          other.monthly == monthly &&
          other.keep == keep &&
          other.feeRate == feeRate;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (today.hashCode) +
      (once.hashCode) +
      (afterMonths.hashCode) +
      (monthly.hashCode) +
      (keep.hashCode) +
      (feeRate.hashCode);

  @override
  String toString() =>
      'PrepaymentInput[today=$today, once=$once, afterMonths=$afterMonths, monthly=$monthly, keep=$keep, feeRate=$feeRate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'today'] = this.today;

    json[r'once'] = this.once;

    json[r'afterMonths'] = this.afterMonths;

    json[r'monthly'] = this.monthly;

    json[r'keep'] = this.keep;

    json[r'feeRate'] = this.feeRate;
    return json;
  }

  /// Returns a new [PrepaymentInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PrepaymentInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'today'), 'Required key "PrepaymentInput[today]" is missing from JSON.');
        assert(json[r'today'] != null, 'Required key "PrepaymentInput[today]" has a null value in JSON.');
        assert(json.containsKey(r'once'), 'Required key "PrepaymentInput[once]" is missing from JSON.');
        assert(json[r'once'] != null, 'Required key "PrepaymentInput[once]" has a null value in JSON.');
        assert(json.containsKey(r'afterMonths'), 'Required key "PrepaymentInput[afterMonths]" is missing from JSON.');
        assert(json[r'afterMonths'] != null, 'Required key "PrepaymentInput[afterMonths]" has a null value in JSON.');
        assert(json.containsKey(r'monthly'), 'Required key "PrepaymentInput[monthly]" is missing from JSON.');
        assert(json[r'monthly'] != null, 'Required key "PrepaymentInput[monthly]" has a null value in JSON.');
        assert(json.containsKey(r'keep'), 'Required key "PrepaymentInput[keep]" is missing from JSON.');
        assert(json[r'keep'] != null, 'Required key "PrepaymentInput[keep]" has a null value in JSON.');
        assert(json.containsKey(r'feeRate'), 'Required key "PrepaymentInput[feeRate]" is missing from JSON.');
        assert(json[r'feeRate'] != null, 'Required key "PrepaymentInput[feeRate]" has a null value in JSON.');
        return true;
      }());

      return PrepaymentInput(
        today: mapValueOfType<String>(json, r'today')!,
        once: mapValueOfType<int>(json, r'once')!,
        afterMonths: mapValueOfType<int>(json, r'afterMonths')!,
        monthly: mapValueOfType<int>(json, r'monthly')!,
        keep: PrepaymentKeep.fromJson(json[r'keep'])!,
        feeRate: mapValueOfType<int>(json, r'feeRate')!,
      );
    }
    return null;
  }

  static List<PrepaymentInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PrepaymentInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PrepaymentInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PrepaymentInput> mapFromJson(dynamic json) {
    final map = <String, PrepaymentInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PrepaymentInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PrepaymentInput-objects as value to a dart map
  static Map<String, List<PrepaymentInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PrepaymentInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PrepaymentInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'today',
    'once',
    'afterMonths',
    'monthly',
    'keep',
    'feeRate',
  };
}
