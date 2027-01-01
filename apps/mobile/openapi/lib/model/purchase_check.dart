//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PurchaseCheck {
  /// Returns a new [PurchaseCheck] instance.
  PurchaseCheck({
    required this.account,
    required this.fits,
    required this.before,
    required this.after,
    required this.fitsFrom,
    required this.until,
  });

  String account;

  /// Whether the account stays above zero. False too when it runs dry anyway.
  bool fits;

  DayBalance before;

  DayBalance after;

  /// The first day on which it would fit. Empty when it fits now, or not at all.
  String? fitsFrom;

  /// Last day that was looked at.
  String until;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PurchaseCheck &&
          other.account == account &&
          other.fits == fits &&
          other.before == before &&
          other.after == after &&
          other.fitsFrom == fitsFrom &&
          other.until == until;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (account.hashCode) +
      (fits.hashCode) +
      (before.hashCode) +
      (after.hashCode) +
      (fitsFrom == null ? 0 : fitsFrom!.hashCode) +
      (until.hashCode);

  @override
  String toString() =>
      'PurchaseCheck[account=$account, fits=$fits, before=$before, after=$after, fitsFrom=$fitsFrom, until=$until]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'account'] = this.account;

    json[r'fits'] = this.fits;

    json[r'before'] = this.before;

    json[r'after'] = this.after;
    if (this.fitsFrom != null) {
      json[r'fitsFrom'] = this.fitsFrom;
    } else {
      json[r'fitsFrom'] = null;
    }

    json[r'until'] = this.until;
    return json;
  }

  /// Returns a new [PurchaseCheck] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PurchaseCheck? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'account'), 'Required key "PurchaseCheck[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "PurchaseCheck[account]" has a null value in JSON.');
        assert(json.containsKey(r'fits'), 'Required key "PurchaseCheck[fits]" is missing from JSON.');
        assert(json[r'fits'] != null, 'Required key "PurchaseCheck[fits]" has a null value in JSON.');
        assert(json.containsKey(r'before'), 'Required key "PurchaseCheck[before]" is missing from JSON.');
        assert(json[r'before'] != null, 'Required key "PurchaseCheck[before]" has a null value in JSON.');
        assert(json.containsKey(r'after'), 'Required key "PurchaseCheck[after]" is missing from JSON.');
        assert(json[r'after'] != null, 'Required key "PurchaseCheck[after]" has a null value in JSON.');
        assert(json.containsKey(r'fitsFrom'), 'Required key "PurchaseCheck[fitsFrom]" is missing from JSON.');
        assert(json.containsKey(r'until'), 'Required key "PurchaseCheck[until]" is missing from JSON.');
        assert(json[r'until'] != null, 'Required key "PurchaseCheck[until]" has a null value in JSON.');
        return true;
      }());

      return PurchaseCheck(
        account: mapValueOfType<String>(json, r'account')!,
        fits: mapValueOfType<bool>(json, r'fits')!,
        before: DayBalance.fromJson(json[r'before'])!,
        after: DayBalance.fromJson(json[r'after'])!,
        fitsFrom: mapValueOfType<String>(json, r'fitsFrom'),
        until: mapValueOfType<String>(json, r'until')!,
      );
    }
    return null;
  }

  static List<PurchaseCheck> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PurchaseCheck>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PurchaseCheck.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PurchaseCheck> mapFromJson(dynamic json) {
    final map = <String, PurchaseCheck>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PurchaseCheck.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PurchaseCheck-objects as value to a dart map
  static Map<String, List<PurchaseCheck>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PurchaseCheck>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PurchaseCheck.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'account',
    'fits',
    'before',
    'after',
    'fitsFrom',
    'until',
  };
}
