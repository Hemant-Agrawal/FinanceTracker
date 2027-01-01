//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokerConnection {
  /// Returns a new [BrokerConnection] instance.
  BrokerConnection({
    required this.id,
    required this.broker,
    required this.accountId,
    required this.account,
    required this.lastReadAt,
  });

  String id;

  Broker broker;

  String accountId;

  String account;

  /// A moment, as an ISO date and time in UTC.
  String? lastReadAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BrokerConnection &&
          other.id == id &&
          other.broker == broker &&
          other.accountId == accountId &&
          other.account == account &&
          other.lastReadAt == lastReadAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (broker.hashCode) +
      (accountId.hashCode) +
      (account.hashCode) +
      (lastReadAt == null ? 0 : lastReadAt!.hashCode);

  @override
  String toString() =>
      'BrokerConnection[id=$id, broker=$broker, accountId=$accountId, account=$account, lastReadAt=$lastReadAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'broker'] = this.broker;

    json[r'accountId'] = this.accountId;

    json[r'account'] = this.account;
    if (this.lastReadAt != null) {
      json[r'lastReadAt'] = this.lastReadAt;
    } else {
      json[r'lastReadAt'] = null;
    }
    return json;
  }

  /// Returns a new [BrokerConnection] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static BrokerConnection? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "BrokerConnection[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "BrokerConnection[id]" has a null value in JSON.');
        assert(json.containsKey(r'broker'), 'Required key "BrokerConnection[broker]" is missing from JSON.');
        assert(json[r'broker'] != null, 'Required key "BrokerConnection[broker]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "BrokerConnection[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "BrokerConnection[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "BrokerConnection[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "BrokerConnection[account]" has a null value in JSON.');
        assert(json.containsKey(r'lastReadAt'), 'Required key "BrokerConnection[lastReadAt]" is missing from JSON.');
        return true;
      }());

      return BrokerConnection(
        id: mapValueOfType<String>(json, r'id')!,
        broker: Broker.fromJson(json[r'broker'])!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        account: mapValueOfType<String>(json, r'account')!,
        lastReadAt: mapValueOfType<String>(json, r'lastReadAt'),
      );
    }
    return null;
  }

  static List<BrokerConnection> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <BrokerConnection>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = BrokerConnection.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, BrokerConnection> mapFromJson(dynamic json) {
    final map = <String, BrokerConnection>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = BrokerConnection.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of BrokerConnection-objects as value to a dart map
  static Map<String, List<BrokerConnection>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<BrokerConnection>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = BrokerConnection.listFromJson(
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
    'broker',
    'accountId',
    'account',
    'lastReadAt',
  };
}
