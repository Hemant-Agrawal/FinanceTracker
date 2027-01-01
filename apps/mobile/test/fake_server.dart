import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

/// Stands in for a RicheButler server, with made-up data. It is as strict as the real one about what it is sent.
class FakeServer {
  FakeServer({this.origin = 'http://192.168.1.20:7227', this.needsCode = false, this.mustChangePassword = false});

  final String origin;
  final bool needsCode;
  bool mustChangePassword;
  bool needsSetup = false;
  String version = '0.3.9';
  bool isOff = false;
  bool isSessionOver = false;
  bool hasBudgets = true;

  /// Where it answers in the home network, and whether the phone is there. Elsewhere nothing answers at that address.
  String homeOrigin = 'http://192.168.1.20:7227';
  bool isAtHome = false;

  /// Another computer has the address of home.
  bool isStranger = false;
  bool knowsHome = true;
  static const homeKey = 'made-up-key';
  List<http.Request> get atHome => [
    for (final request in requests)
      if (request.url.origin == homeOrigin) request,
  ];

  /// Of the person who is signed in.
  List<int>? picture;

  /// Requests as "METHOD /path", with what was sent.
  final requests = <http.Request>[];
  List<String> get log => [for (final request in requests) '${request.method} ${request.url.path}'];
  Map<String, Object?> get lastBody => jsonDecode(requests.last.body) as Map<String, Object?>;

  static const space = '01890000-0000-7000-8000-000000000001';
  static const bank = '01890000-0000-7000-8000-00000000000a';
  static const card = '01890000-0000-7000-8000-00000000000b';
  static const dollars = '01890000-0000-7000-8000-00000000000c';

  final accounts = <Map<String, Object?>>[
    account(bank, 'HDFC Savings', 'bank', 12500050),
    account(card, 'ICICI Credit Card', 'card', -845000),
    account(
      dollars,
      'Travel dollars',
      'bank',
      929000,
      foreign: {
        'currency': 'USD',
        'decimals': 2,
        'amount': 10000,
        'rate': 92900000,
        'rateDate': '2026-12-29',
        'byHand': false,
      },
    ),
  ];

  late List<Map<String, Object?>> rows = [
    entry('t1', 'Blinkit', -45050, tags: ['Party']),
    entry('t2', 'Salary', 14500000, type: 'income', category: 'Salary'),
    entry('t3', 'Card bill', 845000, type: 'transfer', category: 'ICICI Credit Card', targetId: card),
    for (var i = 4; i <= 60; i++) entry('t$i', 'Namma Metro $i', -3000 - i, category: 'Travel'),
  ];

  static Map<String, Object?> account(
    String id,
    String name,
    String kind,
    int balance, {
    Map<String, Object?>? foreign,
  }) => {
    'id': id,
    'spaceId': space,
    'spaceName': 'Private',
    'name': name,
    'kind': kind,
    'holder': null,
    'balance': balance,
    'foreign': foreign,
    'holds': null,
    'canEdit': true,
    'lockedUntil': null,
    'endings': <String>[],
  };

  static Map<String, Object?> entry(
    String id,
    String description,
    int amount, {
    String type = 'expense',
    String category = 'Groceries',
    String targetId = 'category',
    List<String> tags = const [],
    Map<String, Object?> more = const {},
  }) => {
    'id': id,
    'spaceId': space,
    'date': '2026-12-28',
    'description': description,
    'type': type,
    'category': category,
    'account': 'HDFC Savings',
    'accountId': bank,
    'targetId': targetId,
    'amount': amount,
    'foreign': null,
    'received': null,
    'addedBy': 'user',
    'addedByName': 'Asha',
    'bankText': null,
    'canEdit': true,
    'acrossSpaces': false,
    'split': null,
    'family': null,
    'parts': null,
    'people': ['Asha'],
    'loanPayment': null,
    'refundOf': null,
    'refunded': 0,
    'needsReview': false,
    'tags': tags,
    'files': 0,
    ...more,
  };

  http.Client client() => MockClient((request) async {
    requests.add(request);
    if (isOff) throw http.ClientException('off');
    return _answer(request);
  });

  static http.Response json(Object? body, [int status = 200, Map<String, String> headers = const {}]) =>
      http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json; charset=utf-8', ...headers});

  static http.Response refuse(int status, String message) => json({'message': message}, status);

  http.Response _answer(http.Request request) {
    final path = request.url.path;
    final isHome = request.url.origin == homeOrigin && homeOrigin != origin;
    if (isHome ? !isAtHome : request.url.origin != origin) throw http.ClientException('nothing there');
    if (path == '/api/home-proof' && knowsHome) {
      if (!isHome) return refuse(403, 'This only works inside your home network.');
      final key = utf8.encode(isStranger ? 'another-key' : homeKey);
      final text = utf8.encode('${request.url.queryParameters['nonce']}\n$origin');
      return json({'origin': origin, 'proof': base64Url.encode(Hmac(sha256, key).convert(text).bytes)});
    }
    // As version 0.3.8 answers, which does not know every field of today.
    if (path == '/api/status') return json({'needsSetup': needsSetup});
    if (request.method != 'GET' && request.headers['origin'] != origin) return refuse(403, 'Wrong origin');
    final cookies = (request.headers['cookie'] ?? '').split('; ');
    final body = request.body.isEmpty ? null : jsonDecode(request.body) as Map<String, Object?>;
    // Only a budget for everything has an empty category.
    final given = {...?body}..removeWhere((key, _) => path == '/api/budgets' && key == 'category');
    if (given.values.contains(null)) return refuse(400, 'null is not allowed');

    switch (path) {
      case '/api/auth/sign-in/email':
        if (body!['password'] == 'one-too-many') {
          return refuse(429, 'Too many wrong passwords for this email. Wait an hour, or use a passkey.');
        }
        if (body['password'] != 'right-password') return refuse(401, 'Invalid email or password');
        if (needsCode) return json({'twoFactorRedirect': true}, 200, {'set-cookie': 'ft.two_factor=half; Path=/'});
        return json({'token': 'x'}, 200, {'set-cookie': 'ft.session=whole%3D; Max-Age=1209600; Path=/; HttpOnly'});
      case '/api/auth/two-factor/verify-totp' || '/api/auth/two-factor/verify-backup-code':
        if (!cookies.contains('ft.two_factor=half')) return refuse(401, 'Invalid two factor cookie');
        if (body!['code'] != '123456' && body['code'] != 'backup-1') return refuse(401, 'Invalid code');
        return json(
          {'token': 'x'},
          200,
          {'set-cookie': 'ft.session=whole%3D; Path=/; HttpOnly,ft.two_factor=; Max-Age=0; Path=/'},
        );
      case '/api/auth/sign-out':
        return json({'success': true}, 200, {'set-cookie': 'ft.session=; Max-Age=0; Path=/'});
    }
    if (isSessionOver || !cookies.contains('ft.session=whole%3D')) return refuse(401, 'Log in first.');
    if (path == '/api/home-key' && knowsHome) return json({'key': homeKey});
    // One that is too old also leaves out fields the app needs.
    if (path == '/api/me') return json(version == '0.3.8' ? {'version': version} : _me);
    if (mustChangePassword) return refuse(403, 'Choose your own password first.');
    if (path == '/api/pictures/u1' && picture != null) return http.Response.bytes(picture!, 200);
    return switch ((request.method, path)) {
      ('GET', '/api/accounts') => json(accounts),
      ('GET', '/api/today') => json(_today),
      ('GET', '/api/transactions') => _page(request.url),
      ('GET', '/api/tags') => json([
        {'id': 'g1', 'spaceId': space, 'name': 'Party', 'count': 1},
      ]),
      ('POST', '/api/transactions') => _add(body!),
      ('GET', '/api/budgets') => json(budgets),
      ('GET', '/api/budgets/usual') => json([
        {'category': 'Groceries', 'amount': 820000},
        {'category': 'Travel', 'amount': 180000},
      ]),
      ('PUT', '/api/budgets') => _setBudget(body!),
      ('DELETE', '/api/budgets/b1') => _removeBudget('b1'),
      ('GET', '/api/net-worth') => json(_netWorth),
      ('GET', '/api/net-worth/history') => json([
        for (final (month, owned) in [
          ('08', 118000000),
          ('09', 126000000),
          ('10', 121000000),
          ('11', 143000000),
          ('12', 162500000),
        ])
          {'date': '2026-$month-28', 'owned': owned, 'owed': 845000},
      ]),
      ('PUT', _) => _update(path.split('/').last, body!),
      ('DELETE', _) => _delete(path.split('/').last),
      ('GET', '/api/spaces/$space/categories') => json({
        'expense': ['Groceries', 'Travel', 'Other spending'],
        'income': ['Salary'],
      }),
      ('GET', '/api/spaces/$space/categories/all') => json([
        for (final (name, kind) in [('Groceries', 'expense'), ('Travel', 'expense'), ('Salary', 'income')])
          {
            'id': name,
            'kind': kind,
            'name': name,
            'hidden': false,
            'icon': null,
            'standardName': name,
            'isFallback': false,
          },
      ]),
      _ => refuse(404, 'Not found'),
    };
  }

  http.Response _page(Uri url) {
    final query = url.queryParameters;
    final all = url.queryParametersAll;
    final page = int.parse(query['page']!);
    final size = int.parse(query['pageSize']!);
    bool fits(Map<String, Object?> row) {
      final amount = (row['amount']! as int).abs();
      final search = (query['search'] ?? '').toLowerCase();
      return (all['account']?.contains(row['accountId']) ?? true) &&
          (all['category']?.contains(row['category']) ?? true) &&
          (all['tag']?.any((row['tags']! as List).contains) ?? true) &&
          ('${row['description']}'.toLowerCase().contains(search) ||
              (query['searchCategories'] ?? '').split(',').contains(row['category'])) &&
          (query['type'] == null || query['type'] == row['type']) &&
          amount >= int.parse(query['min'] ?? '0') &&
          (query['max'] == null || amount <= int.parse(query['max']!)) &&
          (query['from'] == null || '${row['date']}'.compareTo(query['from']!) >= 0) &&
          (query['to'] == null || '${row['date']}'.compareTo(query['to']!) <= 0) &&
          (all['only'] == null || (all['only']!.contains('review') && row['needsReview'] == true));
    }

    final found = rows.where(fits).toList();
    return json({
      'rows': found.skip((page - 1) * size).take(size).toList(),
      'total': found.length,
      'page': page,
      'pageCount': (found.length + size - 1) ~/ size,
    });
  }

  late List<Map<String, Object?>> budgets = [
    budget('b0', null, 6000000, 4218050),
    budget('b1', 'Groceries', 800000, 925000, carried: 50000),
    budget('b2', 'Travel', 200000, 170000, carried: -10000),
  ];

  static Map<String, Object?> budget(String id, String? category, int amount, int spent, {int carried = 0}) => {
    'id': id,
    'spaceId': space,
    'spaceName': 'Private',
    'isShared': false,
    'canEdit': true,
    'category': category,
    'amount': amount,
    'spent': spent,
    'carry': carried != 0,
    'carried': carried,
  };

  http.Response _setBudget(Map<String, Object?> body) {
    if (!body.containsKey('category')) return refuse(400, 'Check the category.');
    budgets = [
      ...budgets.where((row) => row['category'] != body['category']),
      budget('new', body['category'] as String?, body['amount']! as int, 0),
    ];
    return json({'id': 'new'});
  }

  http.Response _removeBudget(String id) {
    budgets = budgets.where((row) => row['id'] != id).toList();
    return http.Response('', 204);
  }

  static Map<String, Object?> _worth(String id, String name, String kind, int value, {String? holds}) => {
    'accountId': id,
    'groupId': null,
    'name': name,
    'holder': null,
    'spaceName': 'Private',
    'kind': kind,
    'holds': holds,
    'value': value,
  };

  Map<String, Object?> get _netWorth => {
    'owned': [
      {
        'key': 'property',
        'total': 150000000,
        'items': [_worth('flat', 'Flat in Pune', 'investment', 150000000, holds: 'property')],
      },
      {
        'key': 'cash',
        'total': 13345000,
        'items': [_worth(bank, 'HDFC Savings', 'bank', 12416000), _worth(dollars, 'Travel dollars', 'bank', 929000)],
      },
    ],
    'owed': [
      {
        'key': 'cards',
        'total': 845000,
        'items': [_worth(card, 'ICICI Credit Card', 'card', 845000)],
      },
    ],
    'totalOwned': 163345000,
    'totalOwed': 845000,
    'net': 162500000,
  };

  http.Response _add(Map<String, Object?> body) {
    // Sending the same id twice adds it once.
    if (rows.every((row) => row['id'] != body['id'])) {
      final amount = body['amount']! as int;
      rows = [
        entry(
          body['id']! as String,
          body['description']! as String,
          body['type'] == 'expense' ? -amount : amount,
          type: body['type']! as String,
          category: '${body['category'] ?? 'Other'}',
        ),
        ...rows,
      ];
    }
    return json({'id': body['id']}, 201);
  }

  http.Response _update(String id, Map<String, Object?> body) {
    if (body['description'] == 'Locked') return refuse(409, 'This day was checked against the bank.');
    rows = [
      for (final row in rows) row['id'] == id ? {...row, 'description': body['description']} : row,
    ];
    return http.Response('', 204);
  }

  http.Response _delete(String id) {
    rows = rows.where((row) => row['id'] != id).toList();
    return http.Response('', 204);
  }

  Map<String, Object?> get _me => {
    'version': version,
    'id': 'u1',
    'name': 'Asha Rao',
    'email': 'asha@example.test',
    'role': 'admin',
    'mustChangePassword': mustChangePassword,
    'twoFactor': needsCode,
    'spaces': [
      {'id': space, 'name': 'Private', 'kind': 'private', 'role': 'owner'},
    ],
    'features': {'bills': true, 'budgets': hasBudgets},
    'muted': <String>[],
    'reminders': {'timezone': 'Asia/Kolkata', 'hour': 8, 'email': false, 'showAmounts': false},
    'country': 'IN',
    'currency': 'INR',
  };

  Map<String, Object?> get _today => {
    'income': 14500000,
    'spent': 4218050,
    'saved': 1500000,
    'stillDue': 320000,
    'left': 8461950,
    'dues': [
      {
        'billId': 'b1',
        'spaceId': space,
        'name': 'Broadband',
        'kind': 'bill',
        'amount': 117900,
        'dueDate': '2026-12-31',
        'account': 'HDFC Savings',
        'shortBy': 0,
        'isNext': true,
        'canEdit': true,
      },
    ],
    'netWorth': 162500000,
    'accountCount': accounts.length,
    'recent': rows.take(5).toList(),
  };
}
