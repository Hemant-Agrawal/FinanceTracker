//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Holding {
  /// Returns a new [Holding] instance.
  Holding({
    required this.id,
    required this.kind,
    required this.canEdit,
    required this.spaceId,
    required this.spaceName,
    required this.accountId,
    required this.account,
    required this.holder,
    required this.name,
    required this.provider,
    required this.broker,
    required this.isin,
    required this.folio,
    required this.units,
    required this.price,
    required this.priceDate,
    required this.value,
    required this.invested,
    required this.gain,
    required this.yearlyReturn,
    required this.statementTo,
  });

  String id;

  HoldingKind kind;

  bool canEdit;

  String spaceId;

  String spaceName;

  String accountId;

  String account;

  String? holder;

  String name;

  /// The fund house. Empty for stocks, and when it is not known.
  String? provider;

  /// The broker this person connected for the account.
  Broker? broker;

  /// An empty text when it is not known.
  String isin;

  /// Last digits only. An empty text for stocks.
  String folio;

  /// In ten-thousandths, so 105000 is 10.5.
  int units;

  /// Rupees in ten-thousandths, so 1505000 is ₹150.50.
  int price;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String priceDate;

  /// Whole paise, so 12550 is ₹125.50.
  int value;

  /// What is still held has cost this. Empty when the history is not complete.
  int? invested;

  /// Whole paise, so 12550 is ₹125.50.
  int? gain;

  /// In percent a year (XIRR). Empty when it is not known.
  num? yearlyReturn;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String statementTo;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Holding &&
          other.id == id &&
          other.kind == kind &&
          other.canEdit == canEdit &&
          other.spaceId == spaceId &&
          other.spaceName == spaceName &&
          other.accountId == accountId &&
          other.account == account &&
          other.holder == holder &&
          other.name == name &&
          other.provider == provider &&
          other.broker == broker &&
          other.isin == isin &&
          other.folio == folio &&
          other.units == units &&
          other.price == price &&
          other.priceDate == priceDate &&
          other.value == value &&
          other.invested == invested &&
          other.gain == gain &&
          other.yearlyReturn == yearlyReturn &&
          other.statementTo == statementTo;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (kind.hashCode) +
      (canEdit.hashCode) +
      (spaceId.hashCode) +
      (spaceName.hashCode) +
      (accountId.hashCode) +
      (account.hashCode) +
      (holder == null ? 0 : holder!.hashCode) +
      (name.hashCode) +
      (provider == null ? 0 : provider!.hashCode) +
      (broker == null ? 0 : broker!.hashCode) +
      (isin.hashCode) +
      (folio.hashCode) +
      (units.hashCode) +
      (price.hashCode) +
      (priceDate.hashCode) +
      (value.hashCode) +
      (invested == null ? 0 : invested!.hashCode) +
      (gain == null ? 0 : gain!.hashCode) +
      (yearlyReturn == null ? 0 : yearlyReturn!.hashCode) +
      (statementTo.hashCode);

  @override
  String toString() =>
      'Holding[id=$id, kind=$kind, canEdit=$canEdit, spaceId=$spaceId, spaceName=$spaceName, accountId=$accountId, account=$account, holder=$holder, name=$name, provider=$provider, broker=$broker, isin=$isin, folio=$folio, units=$units, price=$price, priceDate=$priceDate, value=$value, invested=$invested, gain=$gain, yearlyReturn=$yearlyReturn, statementTo=$statementTo]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'kind'] = this.kind;

    json[r'canEdit'] = this.canEdit;

    json[r'spaceId'] = this.spaceId;

    json[r'spaceName'] = this.spaceName;

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;
    if (this.holder != null) {
      json[r'holder'] = this.holder;
    } else {
      json[r'holder'] = null;
    }

    json[r'name'] = this.name;
    if (this.provider != null) {
      json[r'provider'] = this.provider;
    } else {
      json[r'provider'] = null;
    }
    if (this.broker != null) {
      json[r'broker'] = this.broker;
    } else {
      json[r'broker'] = null;
    }

    json[r'isin'] = this.isin;

    json[r'folio'] = this.folio;

    json[r'units'] = this.units;

    json[r'price'] = this.price;

    json[r'priceDate'] = this.priceDate;

    json[r'value'] = this.value;
    if (this.invested != null) {
      json[r'invested'] = this.invested;
    } else {
      json[r'invested'] = null;
    }
    if (this.gain != null) {
      json[r'gain'] = this.gain;
    } else {
      json[r'gain'] = null;
    }
    if (this.yearlyReturn != null) {
      json[r'yearlyReturn'] = this.yearlyReturn;
    } else {
      json[r'yearlyReturn'] = null;
    }

    json[r'statementTo'] = this.statementTo;
    return json;
  }

  /// Returns a new [Holding] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Holding? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Holding[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Holding[id]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Holding[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Holding[kind]" has a null value in JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Holding[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Holding[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Holding[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Holding[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Holding[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Holding[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "Holding[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "Holding[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "Holding[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "Holding[account]" has a null value in JSON.');
        assert(json.containsKey(r'holder'), 'Required key "Holding[holder]" is missing from JSON.');
        assert(json.containsKey(r'name'), 'Required key "Holding[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Holding[name]" has a null value in JSON.');
        assert(json.containsKey(r'provider'), 'Required key "Holding[provider]" is missing from JSON.');
        assert(json.containsKey(r'broker'), 'Required key "Holding[broker]" is missing from JSON.');
        assert(json.containsKey(r'isin'), 'Required key "Holding[isin]" is missing from JSON.');
        assert(json[r'isin'] != null, 'Required key "Holding[isin]" has a null value in JSON.');
        assert(json.containsKey(r'folio'), 'Required key "Holding[folio]" is missing from JSON.');
        assert(json[r'folio'] != null, 'Required key "Holding[folio]" has a null value in JSON.');
        assert(json.containsKey(r'units'), 'Required key "Holding[units]" is missing from JSON.');
        assert(json[r'units'] != null, 'Required key "Holding[units]" has a null value in JSON.');
        assert(json.containsKey(r'price'), 'Required key "Holding[price]" is missing from JSON.');
        assert(json[r'price'] != null, 'Required key "Holding[price]" has a null value in JSON.');
        assert(json.containsKey(r'priceDate'), 'Required key "Holding[priceDate]" is missing from JSON.');
        assert(json[r'priceDate'] != null, 'Required key "Holding[priceDate]" has a null value in JSON.');
        assert(json.containsKey(r'value'), 'Required key "Holding[value]" is missing from JSON.');
        assert(json[r'value'] != null, 'Required key "Holding[value]" has a null value in JSON.');
        assert(json.containsKey(r'invested'), 'Required key "Holding[invested]" is missing from JSON.');
        assert(json.containsKey(r'gain'), 'Required key "Holding[gain]" is missing from JSON.');
        assert(json.containsKey(r'yearlyReturn'), 'Required key "Holding[yearlyReturn]" is missing from JSON.');
        assert(json.containsKey(r'statementTo'), 'Required key "Holding[statementTo]" is missing from JSON.');
        assert(json[r'statementTo'] != null, 'Required key "Holding[statementTo]" has a null value in JSON.');
        return true;
      }());

      return Holding(
        id: mapValueOfType<String>(json, r'id')!,
        kind: HoldingKind.fromJson(json[r'kind'])!,
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        holder: mapValueOfType<String>(json, r'holder'),
        name: mapValueOfType<String>(json, r'name')!,
        provider: mapValueOfType<String>(json, r'provider'),
        broker: Broker.fromJson(json[r'broker']),
        isin: mapValueOfType<String>(json, r'isin')!,
        folio: mapValueOfType<String>(json, r'folio')!,
        units: mapValueOfType<int>(json, r'units')!,
        price: mapValueOfType<int>(json, r'price')!,
        priceDate: mapValueOfType<String>(json, r'priceDate')!,
        value: mapValueOfType<int>(json, r'value')!,
        invested: mapValueOfType<int>(json, r'invested'),
        gain: mapValueOfType<int>(json, r'gain'),
        yearlyReturn: json[r'yearlyReturn'] == null ? null : num.parse('${json[r'yearlyReturn']}'),
        statementTo: mapValueOfType<String>(json, r'statementTo')!,
      );
    }
    return null;
  }

  static List<Holding> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Holding>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Holding.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Holding> mapFromJson(dynamic json) {
    final map = <String, Holding>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Holding.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Holding-objects as value to a dart map
  static Map<String, List<Holding>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Holding>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Holding.listFromJson(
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
    'kind',
    'canEdit',
    'spaceId',
    'spaceName',
    'accountId',
    'account',
    'holder',
    'name',
    'provider',
    'broker',
    'isin',
    'folio',
    'units',
    'price',
    'priceDate',
    'value',
    'invested',
    'gain',
    'yearlyReturn',
    'statementTo',
  };
}
