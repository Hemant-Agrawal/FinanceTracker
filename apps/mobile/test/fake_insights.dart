import 'package:http/http.dart' as http;
import 'package:richebutler/utils/day.dart';

import 'fake_server.dart';

/// Reports, dashboards and the bank check of the [FakeServer].
class FakeInsights {
  List<Map<String, Object?>> dashboards = [];

  /// Whether the next save comes too late, because someone changed it elsewhere.
  bool isChangedElsewhere = false;
  Set<String> done = {'f5'};
  int? rate = 300;
  bool isEmpty = false;

  static String _day(int days) => Day.today().plus(days);

  static String _month(int months) => Day.today().startOfMonth.plusMonths(months).value.substring(0, 7);

  http.Response? answer(http.Request request, Map<String, Object?>? body) {
    final path = request.url.path;
    final query = request.url.queryParameters;
    return switch ((request.method, path)) {
      ('GET', '/api/report') => FakeServer.json(_report(query['period']!, Day(query['day']!))),
      ('GET', '/api/checks') => FakeServer.json(_bankCheck),
      ('PUT', '/api/checks/done') => _setDone(body!),
      ('PUT', _) when path.startsWith('/api/checks/rates/') => _setRate(body!),
      ('GET', '/api/dashboards') => FakeServer.json([
        for (final item in dashboards) {'id': item['id'], 'name': item['name']},
      ]),
      ('POST', '/api/dashboards') => _add(body!),
      ('POST', '/api/dashboards/card') => FakeServer.json(_data(body!)),
      ('GET', _) when path.startsWith('/api/dashboards/') => FakeServer.json(_filled(_one(path))),
      ('PUT', _) when path.startsWith('/api/dashboards/') => _save(_one(path), body!),
      ('DELETE', _) when path.startsWith('/api/dashboards/') => _remove(_one(path)),
      _ => null,
    };
  }

  Map<String, Object?> _report(String period, Day day) => {
    'from': day,
    'to': period == 'month' ? day.endOfMonth : day.plusMonths(12).plus(-1),
    'spent': isEmpty ? 0 : 4218050,
    'received': isEmpty ? 0 : 14500000,
    'before': {'from': day.plusMonths(-1), 'to': day.plus(-1), 'spent': isEmpty ? 0 : 4000050},
    'spending': [
      if (!isEmpty) ...[
        {'name': 'Groceries', 'amount': 2500000, 'before': 2600000},
        {'name': 'Travel', 'amount': 1700050, 'before': 1400050},
        {'name': 'Other spending', 'amount': 18000, 'before': 0},
      ],
    ],
    'income': [
      if (!isEmpty) {'name': 'Salary', 'amount': 14500000},
    ],
    'months': [
      for (var back = 5; back >= 0; back--)
        {'month': _month(-back), 'spent': isEmpty ? 0 : 4000000 + back * 250000, 'received': isEmpty ? 0 : 14500000},
    ],
    'payees': [
      if (!isEmpty) ...[
        {'name': 'Blinkit', 'amount': 1250000, 'count': 12},
        {'name': 'IRCTC', 'amount': 420000, 'count': 1},
      ],
    ],
  };

  Map<String, Object?> _finding(String key, String kind, String name, int amount, {int? expected, int? actual}) => {
    'key': key,
    'kind': kind,
    'spaceId': FakeServer.space,
    'accountId': FakeServer.bank,
    'account': 'HDFC Bank',
    'name': name,
    'date': _day(-20),
    'from': null,
    'amount': amount,
    'expected': expected,
    'actual': actual,
    'done': done.contains(key),
    'canEdit': true,
  };

  Map<String, Object?> get _bankCheck => {
    'looked': 420,
    'findings': isEmpty
        ? <Object>[]
        : [
            _finding('f1', 'charge', 'Minimum balance charge', 59000),
            _finding('f2', 'double', 'Airtel', 99900),
            _finding('f3', 'dearer', 'Netflix', 15000, expected: 49900, actual: 64900),
            _finding('f4', 'interest', 'HDFC Bank', 42000, expected: 142000, actual: 100000),
            _finding('f5', 'reward', 'Cashback of May', 25000, expected: 125000, actual: 100000),
          ],
    'savings': [
      {
        'accountId': FakeServer.bank,
        'account': 'HDFC Bank',
        'spaceName': 'Private',
        'canEdit': true,
        'rate': rate,
        'paid': {'from': _day(-200), 'to': _day(-20), 'interest': 100000, 'rate': 275},
      },
    ],
  };

  http.Response _setDone(Map<String, Object?> body) {
    body['done'] == true ? done.add('${body['key']}') : done.remove(body['key']);
    return http.Response('', 204);
  }

  http.Response _setRate(Map<String, Object?> body) {
    rate = body['rate'] as int?;
    return http.Response('', 204);
  }

  Map<String, Object?> _one(String path) => dashboards.firstWhere((item) => item['id'] == path.split('/').last);

  /// What was left out was empty.
  Map<String, Object?> _filled(Map<String, Object?> dashboard) => {
    'spaceId': null,
    ...dashboard,
    'cards': [
      for (final card in dashboard['cards'] as List? ?? const <Object>[])
        {
          'split': null,
          'period': null,
          'categories': <String>[],
          'tags': <String>[],
          'accounts': <String>[],
          ...card as Map<String, Object?>,
        },
    ],
  };

  http.Response _add(Map<String, Object?> body) {
    final id = '01890000-0000-7000-8000-00000000030${dashboards.length}';
    dashboards = [
      ...dashboards,
      {...body, 'id': id, 'version': 1},
    ];
    return FakeServer.json({'id': id}, 201);
  }

  http.Response _save(Map<String, Object?> old, Map<String, Object?> body) {
    if (isChangedElsewhere || body['version'] != old['version']) {
      isChangedElsewhere = false;
      old['version'] = (old['version']! as int) + 1;
      return FakeServer.refuse(409, 'This dashboard was changed somewhere else.');
    }
    final version = (body['version']! as int) + 1;
    old
      ..addAll(body)
      ..['version'] = version;
    return FakeServer.json({'version': version});
  }

  http.Response _remove(Map<String, Object?> old) {
    dashboards = [...dashboards.where((item) => item != old)];
    return http.Response('', 204);
  }

  Map<String, Object?> _data(Map<String, Object?> body) {
    final card = body['card']! as Map<String, Object?>;
    final group = card['source'] == 'net_worth' ? 'net_worth' : '${card['group']}';
    final labels = switch (group) {
      'none' => ['Spent'],
      'category' => ['Groceries', 'Travel', 'Other'],
      'payee' => ['Blinkit', 'IRCTC', 'A shop with a name that is much longer than the others'],
      'weekday' => ['1', '2', '3', '4', '5', '6', '7'],
      'day' || 'week' => [for (var back = 9; back >= 0; back--) _day(-back)],
      'net_worth' => [for (var back = 11; back >= 0; back--) Day.today().plusMonths(-back)],
      'month' => [for (var back = 5; back >= 0; back--) _month(-back)],
      _ => ['trip', 'family'],
    };
    List<int> values(int start) => [
      for (var index = 0; index < labels.length; index++)
        isEmpty ? 0 : (group == 'net_worth' ? 1000 : 1) * (start - index * start ~/ 9) * (index.isEven ? 1 : 2) ~/ 2,
    ];
    final series = card['split'] == null
        ? [
            {'name': null, 'values': values(2500000)},
          ]
        : [
            {'name': 'Groceries', 'values': values(2500000)},
            {'name': 'Travel', 'values': values(1400000)},
            {'name': 'Other', 'values': values(300000)},
          ];
    return {
      'from': Day.today().startOfMonth,
      'to': Day.today(),
      'unit': card['measure'] == 'count' ? 'count' : 'money',
      'labels': labels,
      'series': series,
      'total': isEmpty ? 0 : 4218050,
      'before': body['compare'] == true ? {'from': _day(-60), 'to': _day(-31), 'total': 4000050} : null,
    };
  }
}
