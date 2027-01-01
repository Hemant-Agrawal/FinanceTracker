//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AssetDetailsInput {
  /// Returns a new [AssetDetailsInput] instance.
  AssetDetailsInput({
    required this.kind,
    required this.maturesOn,
    required this.maturityValue,
    this.provider,
    this.rate,
    this.monthly,
  });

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

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AssetDetailsInput &&
          other.kind == kind &&
          other.maturesOn == maturesOn &&
          other.maturityValue == maturityValue &&
          other.provider == provider &&
          other.rate == rate &&
          other.monthly == monthly;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (kind.hashCode) +
      (maturesOn == null ? 0 : maturesOn!.hashCode) +
      (maturityValue == null ? 0 : maturityValue!.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (rate == null ? 0 : rate!.hashCode) +
      (monthly == null ? 0 : monthly!.hashCode);

  @override
  String toString() =>
      'AssetDetailsInput[kind=$kind, maturesOn=$maturesOn, maturityValue=$maturityValue, provider=$provider, rate=$rate, monthly=$monthly]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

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
    return json;
  }

  /// Returns a new [AssetDetailsInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AssetDetailsInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'kind'), 'Required key "AssetDetailsInput[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "AssetDetailsInput[kind]" has a null value in JSON.');
        assert(json.containsKey(r'maturesOn'), 'Required key "AssetDetailsInput[maturesOn]" is missing from JSON.');
        assert(json.containsKey(r'maturityValue'),
            'Required key "AssetDetailsInput[maturityValue]" is missing from JSON.');
        return true;
      }());

      return AssetDetailsInput(
        kind: AssetKind.fromJson(json[r'kind'])!,
        maturesOn: mapValueOfType<String>(json, r'maturesOn'),
        maturityValue: mapValueOfType<int>(json, r'maturityValue'),
        provider: mapValueOfType<String>(json, r'provider'),
        rate: mapValueOfType<int>(json, r'rate'),
        monthly: mapValueOfType<int>(json, r'monthly'),
      );
    }
    return null;
  }

  static List<AssetDetailsInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AssetDetailsInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AssetDetailsInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AssetDetailsInput> mapFromJson(dynamic json) {
    final map = <String, AssetDetailsInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AssetDetailsInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AssetDetailsInput-objects as value to a dart map
  static Map<String, List<AssetDetailsInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AssetDetailsInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AssetDetailsInput.listFromJson(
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
    'maturesOn',
    'maturityValue',
  };
}
