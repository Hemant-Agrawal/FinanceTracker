//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class HandoverContent {
  /// Returns a new [HandoverContent] instance.
  HandoverContent({
    required this.ownerName,
    required this.letter,
    this.items = const [],
    this.cards = const [],
    this.payments = const [],
  });

  String ownerName;

  String letter;

  List<HandoverItem> items;

  /// Cards to cancel. Never the whole number.
  List<HandoverCard> cards;

  /// What goes on by itself, such as premiums and EMIs.
  List<HandoverPayment> payments;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HandoverContent &&
          other.ownerName == ownerName &&
          other.letter == letter &&
          _deepEquality.equals(other.items, items) &&
          _deepEquality.equals(other.cards, cards) &&
          _deepEquality.equals(other.payments, payments);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (ownerName.hashCode) + (letter.hashCode) + (items.hashCode) + (cards.hashCode) + (payments.hashCode);

  @override
  String toString() =>
      'HandoverContent[ownerName=$ownerName, letter=$letter, items=$items, cards=$cards, payments=$payments]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'ownerName'] = this.ownerName;

    json[r'letter'] = this.letter;

    json[r'items'] = this.items;

    json[r'cards'] = this.cards;

    json[r'payments'] = this.payments;
    return json;
  }

  /// Returns a new [HandoverContent] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HandoverContent? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'ownerName'), 'Required key "HandoverContent[ownerName]" is missing from JSON.');
        assert(json[r'ownerName'] != null, 'Required key "HandoverContent[ownerName]" has a null value in JSON.');
        assert(json.containsKey(r'letter'), 'Required key "HandoverContent[letter]" is missing from JSON.');
        assert(json[r'letter'] != null, 'Required key "HandoverContent[letter]" has a null value in JSON.');
        assert(json.containsKey(r'items'), 'Required key "HandoverContent[items]" is missing from JSON.');
        assert(json[r'items'] != null, 'Required key "HandoverContent[items]" has a null value in JSON.');
        assert(json.containsKey(r'cards'), 'Required key "HandoverContent[cards]" is missing from JSON.');
        assert(json[r'cards'] != null, 'Required key "HandoverContent[cards]" has a null value in JSON.');
        assert(json.containsKey(r'payments'), 'Required key "HandoverContent[payments]" is missing from JSON.');
        assert(json[r'payments'] != null, 'Required key "HandoverContent[payments]" has a null value in JSON.');
        return true;
      }());

      return HandoverContent(
        ownerName: mapValueOfType<String>(json, r'ownerName')!,
        letter: mapValueOfType<String>(json, r'letter')!,
        items: HandoverItem.listFromJson(json[r'items']),
        cards: HandoverCard.listFromJson(json[r'cards']),
        payments: HandoverPayment.listFromJson(json[r'payments']),
      );
    }
    return null;
  }

  static List<HandoverContent> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HandoverContent>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HandoverContent.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HandoverContent> mapFromJson(dynamic json) {
    final map = <String, HandoverContent>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HandoverContent.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HandoverContent-objects as value to a dart map
  static Map<String, List<HandoverContent>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HandoverContent>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HandoverContent.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'ownerName',
    'letter',
    'items',
    'cards',
    'payments',
  };
}
