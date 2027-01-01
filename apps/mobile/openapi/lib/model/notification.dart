//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Notification {
  /// Returns a new [Notification] instance.
  Notification({
    required this.id,
    required this.category,
    required this.title,
    required this.body,
    required this.link,
    required this.createdAt,
    required this.read,
  });

  String id;

  NotificationCategory category;

  /// In English, as everything the server writes itself.
  String title;

  String? body;

  /// The page on the website with more about it.
  String? link;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  bool read;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Notification &&
          other.id == id &&
          other.category == category &&
          other.title == title &&
          other.body == body &&
          other.link == link &&
          other.createdAt == createdAt &&
          other.read == read;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (category.hashCode) +
      (title.hashCode) +
      (body == null ? 0 : body!.hashCode) +
      (link == null ? 0 : link!.hashCode) +
      (createdAt.hashCode) +
      (read.hashCode);

  @override
  String toString() =>
      'Notification[id=$id, category=$category, title=$title, body=$body, link=$link, createdAt=$createdAt, read=$read]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'category'] = this.category;

    json[r'title'] = this.title;
    if (this.body != null) {
      json[r'body'] = this.body;
    } else {
      json[r'body'] = null;
    }
    if (this.link != null) {
      json[r'link'] = this.link;
    } else {
      json[r'link'] = null;
    }

    json[r'createdAt'] = this.createdAt;

    json[r'read'] = this.read;
    return json;
  }

  /// Returns a new [Notification] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Notification? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Notification[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Notification[id]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "Notification[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "Notification[category]" has a null value in JSON.');
        assert(json.containsKey(r'title'), 'Required key "Notification[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "Notification[title]" has a null value in JSON.');
        assert(json.containsKey(r'body'), 'Required key "Notification[body]" is missing from JSON.');
        assert(json.containsKey(r'link'), 'Required key "Notification[link]" is missing from JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "Notification[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "Notification[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'read'), 'Required key "Notification[read]" is missing from JSON.');
        assert(json[r'read'] != null, 'Required key "Notification[read]" has a null value in JSON.');
        return true;
      }());

      return Notification(
        id: mapValueOfType<String>(json, r'id')!,
        category: NotificationCategory.fromJson(json[r'category'])!,
        title: mapValueOfType<String>(json, r'title')!,
        body: mapValueOfType<String>(json, r'body'),
        link: mapValueOfType<String>(json, r'link'),
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        read: mapValueOfType<bool>(json, r'read')!,
      );
    }
    return null;
  }

  static List<Notification> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Notification>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Notification.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Notification> mapFromJson(dynamic json) {
    final map = <String, Notification>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Notification.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Notification-objects as value to a dart map
  static Map<String, List<Notification>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Notification>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Notification.listFromJson(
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
    'category',
    'title',
    'body',
    'link',
    'createdAt',
    'read',
  };
}
