import 'package:http/http.dart' as http;

import 'fake_server.dart';

/// Categories, tags, rules and phones for bank messages, as the [FakeServer] answers about them.
class FakeSorting {
  List<Map<String, Object?>> categories = [
    category('Groceries', 'expense'),
    category('Travel', 'expense'),
    category('Salary', 'income'),
  ];
  List<Map<String, Object?>> tags = [
    {'id': 'g1', 'spaceId': FakeServer.space, 'name': 'Party', 'count': 1},
  ];
  List<Map<String, Object?>> rules = [];
  List<Map<String, Object?>> phones = [];

  /// How many older transactions a rule would change.
  int older = 3;

  static Map<String, Object?> category(
    String name,
    String kind, {
    bool hidden = false,
    String? icon,
    bool isStandard = true,
    bool isFallback = false,
  }) => {
    'id': name,
    'kind': kind,
    'name': name,
    'hidden': hidden,
    'icon': icon,
    'standardName': isStandard ? name : null,
    'isFallback': isFallback,
  };

  static Map<String, Object?> rule(String text, String category, {String? rename, String kind = 'expense'}) => {
    'id': text,
    'spaceId': FakeServer.space,
    'kind': kind,
    'text': text,
    'category': category,
    'rename': rename,
  };

  http.Response? answer(http.Request request, Map<String, Object?>? body) {
    http.Response done() => http.Response('', 204);
    http.Response remove(List<Map<String, Object?>> list, String id) {
      list.removeWhere((item) => item['id'] == id);
      return done();
    }

    http.Response change(List<Map<String, Object?>> list, String id) {
      list.firstWhere((item) => item['id'] == id).addAll(body!);
      return done();
    }

    return switch ((request.method, request.url.pathSegments.skip(1).toList())) {
      ('GET', ['spaces', FakeServer.space, 'categories', 'all']) => FakeServer.json(categories),
      ('POST', ['spaces', FakeServer.space, 'categories']) => () {
        categories.add({...category('${body!['name']}', '${body['kind']}', isStandard: false), 'icon': body['icon']});
        return FakeServer.json({'id': body['name']}, 201);
      }(),
      ('PATCH', ['spaces', FakeServer.space, 'categories', final id]) => change(categories, id),
      ('DELETE', ['spaces', FakeServer.space, 'categories', final id]) => remove(categories, id),
      ('GET', ['tags']) => FakeServer.json(tags),
      ('PATCH', ['tags', final id]) => change(tags, id),
      ('DELETE', ['tags', final id]) => remove(tags, id),
      ('GET', ['rules']) => FakeServer.json(rules),
      ('POST', ['rules']) => () {
        rules.add({'rename': null, ...body!, 'id': body['text']});
        return FakeServer.json({'id': body['text']}, 201);
      }(),
      ('DELETE', ['rules', final id]) => remove(rules, id),
      ('POST', ['rules', _, 'apply']) => () {
        final count = older;
        if (body!['trial'] == false) older = 0;
        return FakeServer.json({'count': count});
      }(),
      ('GET', ['message-keys']) => FakeServer.json(phones),
      ('POST', ['message-keys']) => () {
        phones.add({
          'id': 'k${phones.length + 1}',
          'name': body!['name'],
          'createdAt': '2026-12-31T06:30:00.000Z',
          'lastUsedAt': null,
        });
        return FakeServer.json({
          'id': phones.last['id'],
          'token': 'made-up-token',
          'url': 'https://money.example.test/api/messages',
        }, 201);
      }(),
      ('DELETE', ['message-keys', final id]) => remove(phones, id),
      _ => null,
    };
  }
}
