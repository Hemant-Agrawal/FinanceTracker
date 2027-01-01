//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WaitingMessage {
  /// Returns a new [WaitingMessage] instance.
  WaitingMessage({
    required this.id,
    required this.date,
    required this.amount,
    required this.payee,
    required this.ending,
    required this.doubt,
    required this.accountId,
  });

  String id;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  /// Below zero for money out.
  int amount;

  String payee;

  /// Last digits of the account or card.
  String? ending;

  /// sender: nobody can say that it is from the bank. repeat: looks like one that is there. large: unusually much.
  MessageDoubt? doubt;

  /// The account its last digits belong to, when that is known.
  String? accountId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is WaitingMessage &&
          other.id == id &&
          other.date == date &&
          other.amount == amount &&
          other.payee == payee &&
          other.ending == ending &&
          other.doubt == doubt &&
          other.accountId == accountId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (date.hashCode) +
      (amount.hashCode) +
      (payee.hashCode) +
      (ending == null ? 0 : ending!.hashCode) +
      (doubt == null ? 0 : doubt!.hashCode) +
      (accountId == null ? 0 : accountId!.hashCode);

  @override
  String toString() =>
      'WaitingMessage[id=$id, date=$date, amount=$amount, payee=$payee, ending=$ending, doubt=$doubt, accountId=$accountId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'date'] = this.date;

    json[r'amount'] = this.amount;

    json[r'payee'] = this.payee;
    if (this.ending != null) {
      json[r'ending'] = this.ending;
    } else {
      json[r'ending'] = null;
    }
    if (this.doubt != null) {
      json[r'doubt'] = this.doubt;
    } else {
      json[r'doubt'] = null;
    }
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    } else {
      json[r'accountId'] = null;
    }
    return json;
  }

  /// Returns a new [WaitingMessage] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static WaitingMessage? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "WaitingMessage[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "WaitingMessage[id]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "WaitingMessage[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "WaitingMessage[date]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "WaitingMessage[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "WaitingMessage[amount]" has a null value in JSON.');
        assert(json.containsKey(r'payee'), 'Required key "WaitingMessage[payee]" is missing from JSON.');
        assert(json[r'payee'] != null, 'Required key "WaitingMessage[payee]" has a null value in JSON.');
        assert(json.containsKey(r'ending'), 'Required key "WaitingMessage[ending]" is missing from JSON.');
        assert(json.containsKey(r'doubt'), 'Required key "WaitingMessage[doubt]" is missing from JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "WaitingMessage[accountId]" is missing from JSON.');
        return true;
      }());

      return WaitingMessage(
        id: mapValueOfType<String>(json, r'id')!,
        date: mapValueOfType<String>(json, r'date')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        payee: mapValueOfType<String>(json, r'payee')!,
        ending: mapValueOfType<String>(json, r'ending'),
        doubt: MessageDoubt.fromJson(json[r'doubt']),
        accountId: mapValueOfType<String>(json, r'accountId'),
      );
    }
    return null;
  }

  static List<WaitingMessage> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <WaitingMessage>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = WaitingMessage.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, WaitingMessage> mapFromJson(dynamic json) {
    final map = <String, WaitingMessage>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = WaitingMessage.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of WaitingMessage-objects as value to a dart map
  static Map<String, List<WaitingMessage>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<WaitingMessage>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = WaitingMessage.listFromJson(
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
    'date',
    'amount',
    'payee',
    'ending',
    'doubt',
    'accountId',
  };
}
