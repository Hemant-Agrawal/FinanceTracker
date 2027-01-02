//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CasScheme {
  /// Returns a new [CasScheme] instance.
  CasScheme({
    required this.index,
    required this.name,
    required this.isin,
    required this.folio,
    required this.units,
    required this.price,
    required this.value,
    required this.newEntries,
    this.before,
    this.after,
    required this.problem,
  });

  /// Its place in the statement, which names it in the import.
  int index;

  String name;

  String? isin;

  /// Last digits only.
  String folio;

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// Rupees in ten-thousandths, so 1505000 is ₹150.50.
  int? price;

  /// Whole paise, so 12550 is ₹125.50.
  int? value;

  int newEntries;

  /// Held here now. Empty for a fund that is not here yet.
  int? before;

  /// Held here after the import.
  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  int? after;

  /// Why it cannot be imported.
  String? problem;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CasScheme &&
          other.index == index &&
          other.name == name &&
          other.isin == isin &&
          other.folio == folio &&
          other.units == units &&
          other.price == price &&
          other.value == value &&
          other.newEntries == newEntries &&
          other.before == before &&
          other.after == after &&
          other.problem == problem;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (index.hashCode) +
      (name.hashCode) +
      (isin == null ? 0 : isin!.hashCode) +
      (folio.hashCode) +
      (units.hashCode) +
      (price == null ? 0 : price!.hashCode) +
      (value == null ? 0 : value!.hashCode) +
      (newEntries.hashCode) +
      (before == null ? 0 : before!.hashCode) +
      (after == null ? 0 : after!.hashCode) +
      (problem == null ? 0 : problem!.hashCode);

  @override
  String toString() =>
      'CasScheme[index=$index, name=$name, isin=$isin, folio=$folio, units=$units, price=$price, value=$value, newEntries=$newEntries, before=$before, after=$after, problem=$problem]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'index'] = this.index;

    json[r'name'] = this.name;
    if (this.isin != null) {
      json[r'isin'] = this.isin;
    } else {
      json[r'isin'] = null;
    }

    json[r'folio'] = this.folio;

    json[r'units'] = this.units;
    if (this.price != null) {
      json[r'price'] = this.price;
    } else {
      json[r'price'] = null;
    }
    if (this.value != null) {
      json[r'value'] = this.value;
    } else {
      json[r'value'] = null;
    }

    json[r'newEntries'] = this.newEntries;
    if (this.before != null) {
      json[r'before'] = this.before;
    }
    if (this.after != null) {
      json[r'after'] = this.after;
    }
    if (this.problem != null) {
      json[r'problem'] = this.problem;
    } else {
      json[r'problem'] = null;
    }
    return json;
  }

  /// Returns a new [CasScheme] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CasScheme? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'index'), 'Required key "CasScheme[index]" is missing from JSON.');
        assert(json[r'index'] != null, 'Required key "CasScheme[index]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "CasScheme[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "CasScheme[name]" has a null value in JSON.');
        assert(json.containsKey(r'isin'), 'Required key "CasScheme[isin]" is missing from JSON.');
        assert(json.containsKey(r'folio'), 'Required key "CasScheme[folio]" is missing from JSON.');
        assert(json[r'folio'] != null, 'Required key "CasScheme[folio]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "CasScheme[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "CasScheme[units]" has a null value in JSON.');
        assert(json.containsKey(r'price'), 'Required key "CasScheme[price]" is missing from JSON.');
        assert(json.containsKey(r'value'), 'Required key "CasScheme[value]" is missing from JSON.');
        assert(json.containsKey(r'newEntries'), 'Required key "CasScheme[newEntries]" is missing from JSON.');
        assert(json[r'newEntries'] != null, 'Required key "CasScheme[newEntries]" has a null value in JSON.');
        assert(json.containsKey(r'problem'), 'Required key "CasScheme[problem]" is missing from JSON.');
        return true;
      }());

      return CasScheme(
        index: mapValueOfType<int>(json, r'index')!,
        name: mapValueOfType<String>(json, r'name')!,
        isin: mapValueOfType<String>(json, r'isin'),
        folio: mapValueOfType<String>(json, r'folio')!,
        units: mapValueOfType<int>(json, r'units')!,
        price: mapValueOfType<int>(json, r'price'),
        value: mapValueOfType<int>(json, r'value'),
        newEntries: mapValueOfType<int>(json, r'newEntries')!,
        before: mapValueOfType<int>(json, r'before'),
        after: mapValueOfType<int>(json, r'after'),
        problem: mapValueOfType<String>(json, r'problem'),
      );
    }
    return null;
  }

  static List<CasScheme> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CasScheme>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CasScheme.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CasScheme> mapFromJson(dynamic json) {
    final map = <String, CasScheme>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CasScheme.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CasScheme-objects as value to a dart map
  static Map<String, List<CasScheme>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CasScheme>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CasScheme.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'index',
    'name',
    'isin',
    'folio',
    'units',
    'price',
    'value',
    'newEntries',
    'problem',
  };
}
