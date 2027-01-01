//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AssetInput {
  /// Returns a new [AssetInput] instance.
  AssetInput({
    required this.target,
    required this.kind,
    required this.maturesOn,
    required this.maturityValue,
    this.provider,
    this.rate,
    this.monthly,
    required this.date,
    required this.value,
    required this.invested,
  });

  AssetTarget target;

  AssetKind kind;

  String? maturesOn;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? maturityValue;

  String? provider;

  /// Minimum value: 0
  /// Maximum value: 10000
  int? rate;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? monthly;

  String date;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int value;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int? invested;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AssetInput &&
          other.target == target &&
          other.kind == kind &&
          other.maturesOn == maturesOn &&
          other.maturityValue == maturityValue &&
          other.provider == provider &&
          other.rate == rate &&
          other.monthly == monthly &&
          other.date == date &&
          other.value == value &&
          other.invested == invested;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (target.hashCode) +
      (kind.hashCode) +
      (maturesOn == null ? 0 : maturesOn!.hashCode) +
      (maturityValue == null ? 0 : maturityValue!.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (monthly == null ? 0 : monthly!.hashCode) +
      (date.hashCode) +
      (value.hashCode) +
      (invested == null ? 0 : invested!.hashCode);

  @override
  String toString() =>
      'AssetInput[target=$target, kind=$kind, maturesOn=$maturesOn, maturityValue=$maturityValue, provider=$provider, rate=$rate, monthly=$monthly, date=$date, value=$value, invested=$invested]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'target'] = this.target;

    json[r'kind'] = this.kind;
    if (this.maturesOn != null) {
      json[r'maturesOn'] = this.maturesOn;
    } else {
      json[r'maturesOn'] = null;
    }
    if (this.maturityValue != null) {
      json[r'maturityValue'] = this.maturityValue;
    } else {
      json[r'maturityValue'] = null;
    }
    if (this.provider != null) {
      json[r'provider'] = this.provider;
    }
    if (this.rate != null) {
      json[r'rate'] = this.rate;
    }
    if (this.monthly != null) {
      json[r'monthly'] = this.monthly;
    }

    json[r'date'] = this.date;

    json[r'value'] = this.value;
    if (this.invested != null) {
      json[r'invested'] = this.invested;
    } else {
      json[r'invested'] = null;
    }
    return json;
  }

  /// Returns a new [AssetInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AssetInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'target'), 'Required key "AssetInput[target]" is missing from JSON.');
        assert(json[r'target'] != null, 'Required key "AssetInput[target]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "AssetInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "AssetInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'maturesOn'), 'Required key "AssetInput[maturesOn]" is missing from JSON.');
        assert(json.containsKey(r'maturityValue'), 'Required key "AssetInput[maturityValue]" is missing from JSON.');
        assert(json.containsKey(r'date'), 'Required key "AssetInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "AssetInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "AssetInput[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "AssetInput[value]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "AssetInput[invested]" is missing from JSON.');
        return true;
      }());

      return AssetInput(
        target: AssetTarget.fromJson(json[r'target'])!,
        kind: AssetKind.fromJson(json[r'kind'])!,
        maturesOn: mapValueOfType<String>(json, r'maturesOn'),
        maturityValue: mapValueOfType<int>(json, r'maturityValue'),
        provider: mapValueOfType<String>(json, r'provider'),
        rate: mapValueOfType<int>(json, r'rate'),
        monthly: mapValueOfType<int>(json, r'monthly'),
        date: mapValueOfType<String>(json, r'date')!,
        value: mapValueOfType<int>(json, r'value')!,
        invested: mapValueOfType<int>(json, r'invested'),
      );
    }
    return null;
  }

  static List<AssetInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AssetInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AssetInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AssetInput> mapFromJson(dynamic json) {
    final map = <String, AssetInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AssetInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AssetInput-objects as value to a dart map
  static Map<String, List<AssetInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AssetInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AssetInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'target',
    'kind',
    'maturesOn',
    'maturityValue',
    'date',
    'value',
    'invested',
  };
}
