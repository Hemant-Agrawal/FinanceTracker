import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'fake_files.dart';
import 'fake_imports.dart';
import 'fake_insights.dart';
import 'fake_outside.dart';
import 'fake_person.dart';
import 'fake_sorting.dart';

/// Stands in for a RicheButler server, with made-up data. It is as strict as the real one about what it is sent.
class FakeServer {
  FakeServer({this.origin = 'http://192.168.1.20:7227', this.needsCode = false, this.mustChangePassword = false});

  final String origin;
  final bool needsCode;
  bool mustChangePassword;
  bool needsSetup = false;
  String version = '0.3.10';
  bool isOff = false;
  bool isSessionOver = false;
  bool hasPlans = true;
  final insights = FakeInsights();
  late final files = FakeFiles(this);
  final imports = FakeImports();
  final outside = FakeOutside();
  final sorting = FakeSorting();
  late final person = FakePerson(this);
  final phone = FakePhone();
  bool hasFamily = false;

  /// What waits for an answer of the person who is signed in: [waiting] fills it.
  List<Map<String, Object?>> invitations = [];
  List<Map<String, Object?>> connections = [];
  String askedMe = 'idle';
  String askedBy = 'idle';
  final joined = <String>[];
  final roles = {'u1': 'owner', 'u2': 'viewer'};

  void waiting() {
    invitations = [
      {'id': 'i1', 'spaceName': 'Rao family', 'kind': 'family', 'role': 'editor', 'invitedBy': 'Meera Rao'},
      {'id': 'i2', 'spaceName': 'Goa trip', 'kind': 'group', 'role': 'editor', 'invitedBy': 'Kabir Shah'},
    ];
    connections = [
      {'id': 'c1', 'isMine': false, 'name': 'Kabir Shah', 'email': 'kabir@example.test'},
      {'id': 'c2', 'isMine': true, 'name': null, 'email': 'priya@example.test'},
    ];
    askedMe = 'waiting';
  }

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

  /// What was sent last with a method to a path.
  Map<String, Object?> sent(String method, String path) =>
      jsonDecode(requests.lastWhere((request) => request.method == method && request.url.path == path).body)
          as Map<String, Object?>;

  /// What was asked for last from a path.
  Map<String, String> asked(String path) =>
      requests.lastWhere((request) => request.url.path == path).url.queryParameters;

  static const space = '01890000-0000-7000-8000-000000000001';
  static const family = '01890000-0000-7000-8000-000000000002';
  static const trip = '01890000-0000-7000-8000-000000000003';
  static const flat = '01890000-0000-7000-8000-000000000004';
  static const bank = '01890000-0000-7000-8000-00000000000a';
  static const card = '01890000-0000-7000-8000-00000000000b';
  static const demat = '01890000-0000-7000-8000-00000000000e';
  static const loan = '01890000-0000-7000-8000-00000000000f';
  static const dollars = '01890000-0000-7000-8000-00000000000c';

  final accounts = <Map<String, Object?>>[
    account(bank, 'HDFC Savings', 'bank', 12500050),
    account(card, 'ICICI Credit Card', 'card', -845000),
    {...account(demat, 'Zerodha', 'investment', 3956250), 'holds': 'stock'},
    {...account(loan, 'Home loan', 'loan', -240000000), 'holds': 'home_loan'},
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
    entry(
      't50',
      'Swiggy',
      -48000,
      more: {
        'account': 'ICICI Credit Card',
        'accountId': card,
        'reward': {'kind': 'points', 'amount': 30, 'worth': 750},
      },
    ),
    entry('t3', 'Card bill', 845000, type: 'transfer', category: 'ICICI Credit Card', targetId: card),
    for (var i = 4; i <= 60; i++)
      // The one above has its place, so there are still 60.
      if (i != 50) entry('t$i', 'Namma Metro $i', -3000 - i, category: 'Travel'),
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
    if (path == '/api/status') return json({'needsSetup': needsSetup, 'emailReady': true});
    if (request.method != 'GET' && request.headers['origin'] != origin) return refuse(403, 'Wrong origin');
    final cookies = (request.headers['cookie'] ?? '').split('; ');
    final isFile = (request.headers['content-type'] ?? '').startsWith('application/octet-stream');
    final body = isFile || request.body.isEmpty ? null : jsonDecode(request.body) as Map<String, Object?>;
    // Only a budget for everything has an empty category.
    // So has what someone does not know about an investment.
    final given = {...?body}
      ..removeWhere((key, _) => path == '/api/budgets' && key == 'category')
      ..removeWhere((key, _) => path.startsWith('/api/assets') && _mayBeEmpty.contains(key))
      ..removeWhere((key, _) => path.endsWith('/loan-payment') && key == 'kind')
      // A card does not have to belong to an account.
      ..removeWhere((key, _) => path.startsWith('/api/vault') && key == 'accountId')
      // No limit, no end and no fee are all said by an empty field.
      ..removeWhere((key, _) => path.startsWith('/api/rewards'))
      // Somebody else paid, or the account is said later.
      ..removeWhere((key, _) => path.startsWith('/api/splitting') && key == 'accountId')
      // Something new, or something that is not in the app.
      // For all spaces, or no rate to compare with.
      ..removeWhere((key, _) => path.startsWith('/api/dashboards') || path.startsWith('/api/checks'))
      // A country does not have to be chosen.
      ..removeWhere((key, _) => path == '/api/me/profile')
      // Only a password, or only a hint.
      ..removeWhere((key, _) => path == '/api/file-passwords')
      ..removeWhere((key, _) => path == '/api/handover/notes' && (key == 'id' || key == 'accountId'));
    if (given.values.contains(null)) return refuse(400, 'null is not allowed');

    switch (path) {
      case '/api/auth/sign-in/email':
        if (body!['password'] == 'one-too-many') {
          return refuse(429, 'Too many wrong passwords for this email. Wait an hour, or use a passkey.');
        }
        if (body['password'] != person.password) return refuse(401, 'Invalid email or password');
        if (needsCode) return json({'twoFactorRedirect': true}, 200, {'set-cookie': 'ft.two_factor=half; Path=/'});
        return json({'token': 'x'}, 200, {'set-cookie': 'ft.session=whole%3D; Max-Age=1209600; Path=/; HttpOnly'});
      case '/api/auth/two-factor/verify-totp' || '/api/auth/two-factor/verify-backup-code':
        if (cookies.contains('ft.session=whole%3D')) {
          // Someone who is in already turns the codes on.
          if (body!['code'] != '123456') return refuse(401, 'Invalid code');
          person.hasTwoFactor = true;
          return json({'token': 'x'});
        }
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
    if (mustChangePassword && path != '/api/auth/change-password') {
      return refuse(403, 'Choose your own password first.');
    }
    if (path == '/api/pictures/u1' && picture != null) return http.Response.bytes(picture!, 200);
    final own = person.answer(request, body);
    if (own != null) return own;
    final insight = insights.answer(request, body);
    if (insight != null) return insight;
    final connected = outside.answer(request, body);
    if (connected != null) return connected;
    final sorted = sorting.answer(request, body);
    if (sorted != null) return sorted;
    final import = imports.answer(request, body);
    if (import != null) return import;
    final file = files.answer(request, body);
    if (file != null) return file;
    return switch ((request.method, path)) {
      ('GET', '/api/accounts') => json(accounts),
      ('POST', '/api/accounts') => _addAccount(body!),
      ('GET', '/api/currencies') => json([
        {
          'code': 'USD',
          'decimals': 2,
          'daily': {'rate': 92900000, 'date': '2026-12-29'},
        },
        {'code': 'JPY', 'decimals': 0, 'daily': null},
      ]),
      ('GET', _) when path.endsWith('/balance') => json({
        'date': request.url.queryParameters['date'],
        'balance': accounts.firstWhere((account) => path.contains('${account['id']}'))['balance'],
      }),
      (_, _) when path.startsWith('/api/accounts/') => http.Response('', 204),
      ('GET', '/api/contacts') => json([
        {'id': 'u2', 'name': 'Ravi Rao', 'email': 'ravi@example.test', 'connected': true},
      ]),
      _ when path.startsWith('/api/vault') => _vault(request.method, path.substring('/api/vault'.length), body),
      _ when path.startsWith('/api/rewards') => _reward(request.method, path.substring('/api/rewards'.length), body),
      _ when path.startsWith('/api/splitting') => _split(request, path.substring('/api/splitting'.length), body),
      _ when path.startsWith('/api/handover') => _handover(request.method, path.substring('/api/handover'.length)),
      ('GET', '/api/invitations') => json(invitations),
      ('POST', _) when path.startsWith('/api/invitations/') => _answerInvitation(path.split('/').last, body!),
      ('GET', '/api/connections') => json(connections),
      ('POST', '/api/connections') =>
        (body!['email']! as String).contains('@') ? http.Response('', 204) : refuse(400, 'Enter an email address.'),
      ('POST' || 'DELETE', _) when path.startsWith('/api/connections/') => _answerConnection(path.split('/').last),
      ('DELETE', '/api/contacts/u2') => http.Response('', 204),
      ('POST', '/api/links/check') => json({
        'kind': 'invite',
        'spaceName': body!['token'] == 'only-for-someone-new-1' ? null : 'Shah family',
        'allowsSignup': true,
      }),
      ('POST', '/api/links/accept') => _join('Shah family', http.Response('', 204)),
      ('POST', '/api/spaces') => _join(
        body!['name']! as String,
        json({'id': family, 'name': body['name'], 'kind': 'family', 'role': 'owner'}, 201),
      ),
      ('GET', _) when path.endsWith('/members') && !path.contains(space) => json([
        for (final (id, name) in [('u1', 'Asha Rao'), ('u2', 'Ravi Rao')])
          if (roles[id] case final role?)
            {'userId': id, 'name': name, 'email': '${name.split(' ').first.toLowerCase()}@example.test', 'role': role},
      ]),
      ('PATCH', _) when path.contains('/members/') => _setRole(path.split('/').last, body!),
      ('DELETE', _) when path.startsWith('/api/spaces/$family/members/') => _leave(path.split('/').last),
      ('POST', '/api/contacts/invite') => http.Response('', 204),
      ('POST', '/api/invites') => json({
        'url': '$origin/join/made-up-code',
        'expiresAt': '2027-01-08T10:00:00.000Z',
      }, 201),
      ('PUT' || 'DELETE', _) when path.endsWith('/family') => http.Response('', 204),
      ('DELETE', _) when path.contains('/members/') => http.Response('', 204),
      ('GET', '/api/today') => json(_today),
      ('GET', '/api/transactions') => _page(request.url),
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
      _ when path.startsWith('/api/bills') => _bill(request.method, path.substring('/api/bills'.length), body),
      _ when path.startsWith('/api/assets') => _asset(request.method, path.substring('/api/assets'.length), body),
      _ when path.startsWith('/api/investments') => _invest(
        request.method,
        path.substring('/api/investments'.length),
        body,
      ),
      _ when path.startsWith('/api/loans') => _loan(request.method, path.substring('/api/loans'.length), body),
      ('PUT', _) when path.endsWith('/loan-payment') => http.Response('', 204),
      _ when path.startsWith('/api/goals') => _goal(request.method, path.substring('/api/goals'.length), body),
      ('GET', '/api/calendar') => json(_calendar(request.url.queryParameters)),
      ('GET', '/api/calendar/milestones') => json([
        {'kind': 'goal', 'date': _in(0), 'name': 'Scooter', 'detail': null, 'amount': null},
        {'kind': 'worth', 'date': _in(-1), 'name': '', 'detail': null, 'amount': 150000000},
      ]),
      ('POST', '/api/calendar/purchase') => json({
        'account': 'HDFC Savings',
        'fits': false,
        'before': {'date': _in(9), 'balance': 4000000},
        'after': {'date': _in(9), 'balance': -1000000},
        'fitsFrom': _in(30),
        'until': _in(90),
      }),
      ('GET', '/api/spaces/$space/members') => json([
        for (final (id, name) in [('u1', 'Asha Rao'), ('u2', 'Ravi Rao')])
          {'userId': id, 'name': name, 'email': '${name.split(' ').first.toLowerCase()}@example.test', 'role': 'owner'},
      ]),
      ('PUT', _) => _update(path.split('/').last, body!),
      ('DELETE', _) => _delete(path.split('/').last),
      ('GET', '/api/spaces/$space/categories') => json({
        'expense': ['Groceries', 'Travel', 'Other spending'],
        'income': ['Salary'],
      }),
      _ => refuse(404, 'Not found'),
    };
  }

  http.Response _page(Uri url) {
    final query = url.queryParameters;
    final all = url.queryParametersAll;
    final page = int.parse(query['page'] ?? '1');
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
          (query['review'] != 'true' || row['needsReview'] == true) &&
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

  http.Response _addAccount(Map<String, Object?> body) {
    accounts.add(
      account('new${accounts.length}', '${body['name']}', '${body['kind']}', body['openingBalance']! as int),
    );
    return json({'id': accounts.last['id']}, 201);
  }

  /// The rates of the credit card. Empty until someone enters them.
  Map<String, Object?>? rewardPlan = {
    'kind': 'points',
    'earn': 2,
    'per': 15000,
    'cap': null,
    'statementDay': 15,
    'pointValue': 2500,
    'validMonths': 24,
    'rules': [
      {
        'earn': 10,
        'per': 15000,
        'label': 'Groceries, Travel',
        'categories': ['Groceries', 'Travel'],
        'texts': ['Swiggy'],
        'cap': 1000,
        'baseAfterCap': true,
      },
    ],
  };
  Map<String, Object?> cardTerms = {
    'statementDay': 15,
    'annualFee': 118000,
    'feeDate': _in(-100),
    'skipsUnrewarded': true,
    'goals': [
      {'kind': 'fee', 'label': '', 'spend': 10000000, 'period': 'year', 'worth': null},
      {'kind': 'lounge', 'label': '2 domestic visits', 'spend': 5000000, 'period': 'quarter', 'worth': 200000},
    ],
  };
  int? received;
  List<Map<String, Object?>> rewardEntries = [
    {'id': 'r1', 'date': _in(-40), 'kind': 'used', 'amount': 1500, 'cycle': null, 'expiresOn': null},
  ];

  Map<String, Object?> _cycle(int from, int to, int earned, {int? received, int lost = 0}) => {
    'from': _in(from),
    'to': _in(to),
    'spent': 4215000,
    'earned': earned,
    'worth': earned * 25,
    'lost': lost,
    'received': received,
    'parts': [
      {'label': 'Groceries, Travel', 'spent': 1800000, 'earned': 1000, 'cap': 1000},
      {'label': 'Everything else', 'spent': 2415000, 'earned': earned - 1000, 'cap': null},
    ],
  };

  /// What the two groups share. The newest comes first.
  late List<Map<String, Object?>> shared = [
    _shared('s1', 'Dinner at the beach', 360000, '2026-12-28', by: 'p1', money: 'todo'),
    _shared('s2', 'Scooter for two days', 90000, '2026-12-27', by: 'p3', category: 'Travel'),
    {
      ..._shared('s3', '', 50000, '2026-12-26', by: 'p2', category: '', money: 'todo'),
      'kind': 'payment',
      'shares': [
        {'personId': 'p1', 'amount': 50000},
      ],
    },
    for (var i = 4; i <= 30; i++) _shared('s$i', 'Coffee $i', 6000, '2026-11-20', by: 'p1', money: 'done'),
  ];

  static Map<String, Object?> _shared(
    String id,
    String description,
    int amount,
    String date, {
    required String by,
    String category = 'Groceries',
    String money = 'none',
  }) => {
    'id': id,
    'kind': 'expense',
    'date': date,
    'description': description,
    'category': category,
    'amount': amount,
    'paidById': by,
    'shares': [
      for (final person in ['p1', 'p2', 'p3']) {'personId': person, 'amount': amount ~/ 3},
    ],
    'addedBy': 'Asha Rao',
    'money': money,
  };

  List<Map<String, Object?>> people = [
    _person('p1', 'Asha Rao', 160000, userId: 'u1'),
    _person('p2', 'Ravi Rao', -130000, userId: 'u2'),
    _person('p3', 'Priya', -30000),
  ];

  static Map<String, Object?> _person(String id, String name, int balance, {String? userId}) => {
    'id': id,
    'name': name,
    'userId': userId,
    'isMember': userId != null,
    'invited': false,
    'balance': balance,
  };

  http.Response _join(String name, http.Response answer) {
    joined.add(name);
    return answer;
  }

  http.Response _answerInvitation(String id, Map<String, Object?> body) {
    final invitation = invitations.firstWhere((item) => item['id'] == id);
    invitations = invitations.where((item) => item != invitation).toList();
    if (body['accept'] == true && invitation['kind'] == 'family') joined.add(invitation['spaceName']! as String);
    return http.Response('', 204);
  }

  http.Response _answerConnection(String id) {
    connections = connections.where((item) => item['id'] != id).toList();
    return http.Response('', 204);
  }

  http.Response _setRole(String userId, Map<String, Object?> body) {
    if (userId == 'u1') return refuse(409, 'A family needs an owner.');
    roles[userId] = body['role']! as String;
    return http.Response('', 204);
  }

  http.Response _leave(String userId) {
    userId == 'u1' ? hasFamily = false : roles.remove(userId);
    return http.Response('', 204);
  }

  static Map<String, Object?> _handed(String name, {String? accountId, String? noteId, int? amount}) => {
    'noteId': noteId,
    'accountId': accountId,
    'name': name,
    'kind': accountId == null ? null : 'bank',
    'assetKind': null,
    'holder': null,
    'spaceName': null,
    'amount': amount,
    'provider': null,
    'maturesOn': null,
    'parts': <Object>[],
    'fields': <String, Object?>{},
    'nominee': null,
    'needsNominee': accountId != null,
    'bank': null,
  };

  http.Response _handover(String method, String path) {
    final items = [
      _handed('HDFC Savings', accountId: bank, amount: 12500050),
      {
        ..._handed('SBI deposit', accountId: demat, noteId: 'n1', amount: 50000000),
        'kind': 'investment',
        'assetKind': 'fd',
        'nominee': 'Ravi Rao',
        'fields': {'nominee': 'Ravi Rao', 'papers': 'Blue folder'},
      },
      {
        ..._handed('Bank locker', noteId: 'n2'),
        'fields': {'papers': 'The key is with Meera'},
      },
      {..._handed('Home loan', accountId: loan, amount: -240000000), 'kind': 'loan', 'needsNominee': false},
    ];
    final content = {
      'ownerName': 'Asha Rao',
      'letter': 'Call Meera first.',
      'items': [
        {
          ...items.first,
          'provider': 'HDFC Bank',
          'bank': {'accountNumber': '50100000001234', 'ifsc': 'HDFC0000001'},
          'parts': [
            {'name': 'A part of it', 'amount': 100000},
          ],
        },
        ...items.skip(1),
      ],
      'cards': [
        {'label': 'ICICI Credit Card', 'ending': '1111', 'network': 'Visa'},
      ],
      'payments': [
        {'name': 'Broadband', 'kind': 'bill', 'amount': 117900, 'nextDue': '2027-01-31', 'account': 'HDFC Savings'},
      ],
    };
    final parts = path.split('/').where((part) => part.isNotEmpty).toList();
    switch ((method, parts)) {
      case ('GET', []):
        return json({
          'letter': 'Call Meera first.',
          'showAmounts': true,
          'checkedAt': '2026-12-01T10:00:00.000Z',
          'items': items,
          'trustees': [
            {
              'userId': 'u3',
              'name': 'Meera Rao',
              'waitDays': 30,
              'state': askedMe,
              'askedAt': askedMe == 'idle' ? null : '2026-12-30T10:00:00.000Z',
              'opensAt': askedMe == 'idle' ? null : '2027-01-29T10:00:00.000Z',
            },
          ],
          'from': [
            {
              'ownerId': 'u2',
              'ownerName': 'Ravi Rao',
              'waitDays': 14,
              'state': askedBy,
              'opensAt': askedBy == 'idle' ? null : '2027-01-15T10:00:00.000Z',
              'askAgainAt': null,
            },
          ],
        });
      case ('POST', ['preview']):
        return json(content);
      case ('POST', ['from', _, 'read']):
        return json({...content, 'ownerName': 'Ravi Rao'});
      case (_, ['from', _, 'ask']):
        askedBy = method == 'POST' ? 'waiting' : 'idle';
      case ('POST', ['trustees', _, 'answer']):
        askedMe = 'idle';
      case ('PUT', ['notes']):
        return json({'id': 'n9'});
    }
    return http.Response('', 204);
  }

  http.Response _split(http.Request request, String path, Map<String, Object?>? body) {
    final parts = path.split('/').where((part) => part.isNotEmpty).toList();
    Map<String, Object?> page(List<Map<String, Object?>> all) {
      final query = request.url.queryParameters;
      final size = int.parse(query['pageSize'] ?? '25');
      final page = int.parse(query['page'] ?? '1');
      return {
        'rows': all.skip((page - 1) * size).take(size).toList(),
        'total': all.length,
        'page': page,
        'pageCount': (all.length / size).ceil(),
      };
    }

    Map<String, Object?> open(int balance) => {'id': trip, 'name': 'Goa trip', 'balance': balance};
    switch ((request.method, parts)) {
      case ('GET', ['groups']):
        return json([
          {
            'id': trip,
            'name': 'Goa trip',
            'kind': 'group',
            'role': 'owner',
            'people': people.length,
            'balance': 160000,
          },
          {'id': flat, 'name': 'Flat', 'kind': 'group', 'role': 'editor', 'people': 2, 'balance': -40000},
        ]);
      case ('GET', ['friends']):
        return json([
          {
            'key': 'u2',
            'name': 'Ravi Rao',
            'userId': 'u2',
            'balance': 90000,
            'groups': [
              open(130000),
              {'id': flat, 'name': 'Flat', 'balance': -40000},
            ],
          },
          {
            'key': 'priya',
            'name': 'Priya',
            'userId': null,
            'balance': 30000,
            'groups': [open(30000)],
          },
        ]);
      case ('GET', ['between']):
        final rows = [
          for (final entry in shared)
            {
              'id': entry['id'],
              'kind': entry['kind'],
              'date': entry['date'],
              'description': entry['description'],
              'category': entry['category'],
              'amount': entry['amount'],
              'paidByMe': entry['paidById'] == 'p1',
              'effect': entry['paidById'] == 'p1' ? (entry['amount']! as int) ~/ 3 : -(entry['amount']! as int) ~/ 3,
              'group': {'id': trip, 'name': 'Goa trip'},
            },
        ];
        return json(page(rows));
      case ('GET', ['groups', final id]):
        return json({
          'id': id,
          'name': id == flat ? 'Flat' : 'Goa trip',
          'kind': 'group',
          'role': 'owner',
          'canEdit': true,
          'me': 'p1',
          'people': people,
          'debts': [
            {'from': 'p2', 'to': 'p1', 'amount': 130000},
            {'from': 'p3', 'to': 'p1', 'amount': 30000},
          ],
        });
      case ('GET', ['groups', _, 'entries']):
        return json(page(shared));
      case ('GET', ['entries', _, 'matches']):
        return json([
          {
            'id': 't9',
            'date': '2026-12-28',
            'description': 'FISHERMANS WHARF',
            'account': 'HDFC Savings',
            'amount': -360000,
          },
        ]);
      case ('POST', ['groups']) when (body!['name']! as String).isEmpty:
        return refuse(400, 'Enter a name.');
      case ('POST', ['groups' || 'with']):
        return json({'id': trip}, 201);
      case ('POST', ['groups', _, 'people']):
        people = [...people, _person('p${people.length + 1}', '${body!['name']}', 0)];
        return json({'id': 'p${people.length}'}, 201);
      case ('POST', ['groups', _, 'entries']):
        // As the real one: an expense says how it is split, a payment who paid whom.
        final isPayment = body!.containsKey('fromId');
        if (isPayment == body.containsKey('split')) return refuse(400, 'Invalid input');
        return json({'id': 's99'}, 201);
      case ('DELETE', ['entries', final id]):
        shared = shared.where((entry) => entry['id'] != id).toList();
        return http.Response('', 204);
      case ('PUT' || 'POST' || 'DELETE', _):
        return http.Response('', 204);
    }
    return refuse(404, 'Not found');
  }

  http.Response _reward(String method, String path, Map<String, Object?>? body) {
    final parts = path.split('/').where((part) => part.isNotEmpty).toList();
    Map<String, Object?> spent(int from, int to, int amount) => {'from': _in(from), 'to': _in(to), 'spent': amount};
    switch ((method, parts)) {
      case ('GET', []):
        final hasPlan = rewardPlan != null;
        return json([
          {
            'accountId': card,
            'account': 'ICICI Credit Card',
            'spaceId': space,
            'spaceName': 'Private',
            'canEdit': true,
            'plan': rewardPlan,
            'now': hasPlan ? _cycle(-13, 17, 1322, lost: 200) : null,
            'last': hasPlan ? _cycle(-43, -14, 1540, received: received) : null,
            'points': hasPlan
                ? {
                    'balance': 8420,
                    'worth': 210500,
                    'next': {'amount': 1200, 'on': _in(25)},
                  }
                : null,
          },
        ]);
      case ('GET', ['best']):
        return json([
          {
            'accountId': card,
            'account': 'ICICI Credit Card',
            'kind': 'points',
            'earned': 66,
            'worth': 1650,
            'label': 'Groceries, Travel',
            'left': 340,
          },
          {
            'accountId': 'other',
            'account': 'Millennia',
            'kind': 'cashback',
            'earned': 1000,
            'worth': 1000,
            'label': 'Everything else',
            'left': null,
          },
        ]);
      case ('GET', [_, 'overview']):
        return json({
          'terms': cardTerms,
          'statement': spent(-13, 17, 4215000),
          'billed': {'on': _in(-14), 'amount': 1845000, 'open': 845000},
          'month': spent(-28, 2, 3120000),
          'quarter': spent(-88, 2, 5400000),
          'year': spent(-100, 264, 6200000),
          'financialYear': spent(-270, 94, 18400000),
          'goals': [
            for (final (goal, spent, until) in [(0, 6200000, 264), (1, 5400000, 2)])
              if ((cardTerms['goals']! as List).length > goal)
                {
                  ...(cardTerms['goals']! as List)[goal] as Map<String, Object?>,
                  'from': _in(-88),
                  'to': _in(until),
                  'spent': spent,
                  'left': goal == 0 ? 3800000 : 0,
                  'isReached': goal == 1,
                },
          ],
          'value': {'earned': 154000, 'goals': 200000, 'fee': 118000, 'isFeeWaived': false, 'net': 236000},
        });
      case ('GET', [_, 'cycles']):
        return json([_cycle(-43, -14, 1540, received: received), _cycle(-73, -44, 1210, received: 1300)]);
      case ('GET', [_, 'entries']):
        return json(rewardEntries);
      case ('POST', [_, 'entries']):
        if (body!['cycle'] != null) received = body['amount']! as int;
        rewardEntries = [
          {...body, 'id': 'r2', 'expiresOn': body['expiresOn'], 'cycle': body['cycle']},
          ...rewardEntries,
        ];
        return json({'id': 'r2'}, 201);
      case ('DELETE', ['entries', final id]):
        rewardEntries = rewardEntries.where((entry) => entry['id'] != id).toList();
      case ('PUT', [_, 'terms']):
        cardTerms = body!;
      case ('PUT', [_]):
        rewardPlan = body!;
      case ('DELETE', [_]):
        rewardPlan = null;
      default:
        return refuse(404, 'Not found');
    }
    return http.Response('', 204);
  }

  late List<Map<String, Object?>> vault = [
    saved('v1', 'Travel card', 'card', cardType: 'prepaid', ending: '1111'),
    saved('v2', 'HDFC Savings', 'account', accountId: bank, ending: '6789'),
    {...saved('v3', 'Millennia', 'card', cardType: 'debit', ending: '4242'), 'isMine': false, 'ownerName': 'Ravi Rao'},
  ];

  static Map<String, Object?> saved(
    String id,
    String label,
    String kind, {
    String? cardType,
    String? accountId,
    String? ending,
  }) => {
    'id': id,
    'kind': kind,
    'label': label,
    'cardType': cardType,
    'accountId': accountId,
    'isMine': true,
    'ownerName': 'Asha Rao',
    'ending': ending,
    'network': kind == 'card' ? 'Visa' : null,
    'ifsc': kind == 'card' ? null : 'HDFC0001234',
    'branch': null,
    'shares': <Object>[],
    'problem': null,
  };

  http.Response _vault(String method, String rest, Map<String, Object?>? body) {
    final parts = rest.split('/').where((part) => part.isNotEmpty).toList();
    switch ((method, parts)) {
      case ('GET', []):
        return json(vault);
      case ('POST', []):
        final fields = body!['fields']! as Map<String, Object?>;
        final number = '${fields['number'] ?? fields['accountNumber']}';
        vault.add(
          saved(
            'new',
            '${body['label']}',
            '${body['kind']}',
            cardType: body['cardType'] as String?,
            accountId: body['accountId'] as String?,
            ending: number.substring(number.length - 4),
          ),
        );
        return json({'id': 'new'}, 201);
      case ('POST', [final id, 'reveal']):
        return json(
          vault.firstWhere((item) => item['id'] == id)['kind'] == 'card'
              ? {'number': '4111111111111111', 'expiry': '08/29', 'note': 'In the blue wallet'}
              : {'accountNumber': '50100123456789', 'ifsc': 'HDFC0001234'},
        );
      case ('PUT', [final id, 'shares']):
        final shares = [
          for (final share in body!['shares']! as List) {...share as Map<String, Object?>, 'name': 'Ravi Rao'},
        ];
        vault = [
          for (final item in vault) item['id'] == id ? {...item, 'shares': shares} : item,
        ];
        return http.Response('', 204);
      case ('PUT', [_]):
        return http.Response('', 204);
      case ('DELETE', [final id]):
        vault = [...vault.where((item) => item['id'] != id)];
        return http.Response('', 204);
      case ('GET', [_, 'access']):
        return json([
          {'at': '2026-12-30T09:15:00.000Z', 'who': 'Ravi Rao', 'isMe': false, 'what': 'reveal', 'person': null},
          {'at': '2026-12-29T09:15:00.000Z', 'who': 'Asha Rao', 'isMe': true, 'what': 'share', 'person': 'Ravi Rao'},
        ]);
    }
    return refuse(404, 'Not found');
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

  /// A day from today on, because the app goes by the clock.
  static String _in(int days) {
    final now = DateTime.now();
    return DateTime(now.year, now.month, now.day + days, 12).toIso8601String().substring(0, 10);
  }

  static const fund = '01890000-0000-7000-8000-00000000000d';

  late List<Map<String, Object?>> bills = [
    bill('rent', 'House rent', 'bill', 2800000, _in(-2), 'Home'),
    bill('broadband', 'Broadband', 'bill', 117900, _in(3), 'Bills'),
    bill('sip', 'Index fund', 'sip', 1000000, _in(20), 'Groww', targetId: fund),
    bill('pay', 'Salary', 'income', 14500000, _in(26), 'Salary'),
    bill('gym', 'Gym', 'subscription', 150000, null, 'Health'),
  ];

  static Map<String, Object?> bill(
    String id,
    String name,
    String kind,
    int amount,
    String? nextDue,
    String target, {
    String targetId = 'category',
  }) => {
    'id': id,
    'spaceId': space,
    'spaceName': 'Private',
    'canEdit': true,
    'name': name,
    'kind': kind,
    'amount': amount,
    'accountId': bank,
    'account': 'HDFC Savings',
    'targetId': targetId,
    'target': target,
    'frequency': 'monthly',
    'nextDue': nextDue,
    'endDate': null,
    'remindDaysBefore': 3,
    'responsibleId': 'u1',
    'responsible': 'Asha Rao',
    'last': nextDue == null ? null : {'dueDate': _in(-30), 'status': 'paid'},
  };

  final removedBills = <String>[];

  http.Response _bill(String method, String path, Map<String, Object?>? body) {
    final [_, ...parts] = path.split('/');
    switch ((method, parts)) {
      case ('GET', []):
        return json(bills.where((row) => !removedBills.contains(row['id'])).toList());
      case ('GET', [_, 'matches']):
        return json([
          {'id': 't9', 'date': _in(-1), 'description': 'NEFT Landlord', 'amount': -2800000},
        ]);
      case ('POST', []):
        final hasTarget = body!['kind'] == 'sip' || body['kind'] == 'card';
        final target = body['kind'] == 'sip' ? body['toNewAccount'] ?? body['toAccountId'] : body['toAccountId'];
        if ((target != null) != hasTarget || body.containsKey('category') == hasTarget) {
          return refuse(400, 'Choose one of the two.');
        }
        bills = [
          ...bills,
          bill('new', '${body['name']}', '${body['kind']}', body['amount']! as int, '${body['nextDue']}', 'Bills'),
        ];
        return json({'id': 'new'}, 201);
      case ('DELETE', [final id]):
        removedBills.add(id);
      case ('POST', [final id, 'restore']):
        removedBills.remove(id);
      case ('POST', [_, 'pay' || 'skip' || 'undo']) || ('PUT', [_]):
        break;
      default:
        return refuse(404, 'Not found');
    }
    return http.Response('', 204);
  }

  Map<String, Object?> _calendar(Map<String, String> asked) {
    final now = DateTime.now();
    Map<String, Object?> item(int days, String name, int amount, String? billId) => {
      'date': _in(days),
      'spaceId': space,
      'name': name,
      'kind': 'bill',
      'amount': amount,
      'account': 'HDFC Savings',
      'billId': billId,
      'isLate': name == 'House rent',
      'isCounted': true,
    };
    final first = asked['week'] == null
        ? DateTime(int.parse(asked['month']!.substring(0, 4)), int.parse(asked['month']!.substring(5)), 1, 12)
        : DateTime.parse('${asked['week']} 12:00:00');
    final count = asked['week'] == null ? DateTime(first.year, first.month + 1, 0).day : 7;
    final days = [
      for (var i = 0; i < count; i++)
        DateTime(first.year, first.month, first.day + i, 12).toIso8601String().substring(0, 10),
    ];
    return {
      'month': asked['month'],
      'days': [
        for (final day in days)
          {
            'date': day,
            'spent': day == _in(0) ? 45050 : 0,
            'received': 0,
            'balance': day.compareTo(_in(0)) >= 0 ? 9000000 - now.day : null,
          },
      ],
      'items': [
        for (final row in [item(0, 'House rent', -2800000, 'rent'), item(3, 'Broadband', -117900, 'broadband')])
          if (days.contains(row['date'])) row,
      ],
      'ahead': [
        for (var i = 0; i <= 60; i++) {'date': _in(i), 'balance': 9000000 - i * 120000 + (i > 26 ? 8000000 : 0)},
      ],
      'everyday': asked['everyday'] == 'false' ? 0 : 120000,
      'lowest': {'date': _in(26), 'balance': 5880000},
      'short': [
        {'accountId': bank, 'name': 'HDFC Savings', 'date': _in(3), 'by': 50000, 'because': 'Broadband'},
      ],
    };
  }

  late List<Map<String, Object?>> goals = [
    goal('trip', 'Ladakh trip', 15000000, 6200000, monthly: 1100000, targetDate: _in(240)),
    goal('rainy', 'Rainy day', 30000000, 30000000),
    goal('scooter', 'Scooter', 9000000, 9000000, isFinished: true),
  ];

  static Map<String, Object?> goal(
    String id,
    String name,
    int target,
    int saved, {
    int? monthly,
    String? targetDate,
    bool isFinished = false,
  }) => {
    'id': id,
    'spaceId': space,
    'spaceName': 'Private',
    'canEdit': true,
    'name': name,
    'target': target,
    'targetDate': targetDate,
    'saved': saved,
    'monthly': monthly,
    'shares': [
      {'person': 'Asha Rao', 'amount': saved - 1000000},
      {'person': 'Ravi Rao', 'amount': 700000},
      {'person': 'Shared money', 'amount': 300000},
    ],
    'accounts': <Object>[],
    'finished': isFinished,
  };

  http.Response _goal(String method, String path, Map<String, Object?>? body) {
    final [_, ...parts] = path.split('/');
    switch ((method, parts)) {
      case ('GET', []):
        return json(goals);
      case ('GET', [_, 'entries']):
        return json([
          {'id': 'e1', 'date': _in(-5), 'person': 'Ravi Rao', 'amount': 700000},
        ]);
      case ('POST', []):
        if (body!['accountIds'] is! List) return refuse(400, 'accountIds is missing');
        goals = [...goals, goal('new', '${body['name']}', body['target']! as int, 0)];
        return json({'id': 'new'}, 201);
      case ('POST', [_, 'entries']):
        return json({'id': 'e2'}, 201);
      case ('DELETE', [final id]):
        goals = goals.where((row) => row['id'] != id).toList();
      case ('PUT', [final id, 'finished']):
        goals = [
          for (final row in goals) row['id'] == id ? {...row, 'finished': body!['finished']} : row,
        ];
      case ('PUT', [_]) || ('DELETE', [_, 'entries', _]):
        break;
      default:
        return refuse(404, 'Not found');
    }
    return http.Response('', 204);
  }

  static const _mayBeEmpty = {'maturesOn', 'maturityValue', 'invested', 'payout'};

  late List<Map<String, Object?>> assets = [
    asset('deposit', 'SBI deposit', 'fd', 52500000, invested: 50000000, rate: 710, maturesOn: _in(200)),
    asset('flat', 'Flat in Pune', 'property', 150000000),
    asset('old', 'Old deposit', 'fd', 0, closedOn: _in(-90)),
    asset(loan, 'Home loan', 'home_loan', -240000000, rate: 850, monthly: 2500000, provider: 'SBI'),
    asset('bike', 'Scooter loan', 'car_loan', 0, rate: 1050, closedOn: _in(-400)),
  ];

  static Map<String, Object?> asset(
    String id,
    String name,
    String kind,
    int value, {
    int? invested,
    int? rate,
    int? monthly,
    String? provider,
    String? maturesOn,
    String? closedOn,
  }) => {
    'accountId': id,
    'spaceId': space,
    'spaceName': 'Private',
    'name': name,
    'holder': null,
    'canEdit': true,
    'kind': kind,
    'value': value,
    'valueDate': _in(-30),
    'moved': name == 'Home loan' ? 2000000 : 0,
    'invested': invested,
    'gain': invested == null ? null : value - invested,
    'maturesOn': maturesOn,
    'maturityValue': maturesOn == null ? null : 54000000,
    'yearlyReturn': null,
    'closedOn': closedOn,
    'provider': provider,
    'rate': rate,
    'monthly': monthly,
    'monthsLeft': null,
  };

  http.Response _asset(String method, String path, Map<String, Object?>? body) {
    final [_, ...parts] = path.split('/');
    switch ((method, parts)) {
      case ('GET', []):
        return json(assets);
      case ('GET', [_, 'values']):
        return json([
          {'date': _in(-30), 'value': 52500000, 'invested': 50000000},
          {'date': _in(-300), 'value': 50000000, 'invested': 50000000},
        ]);
      case ('POST', []):
        final target = body!['target']! as Map<String, Object?>;
        if (target.values.contains(null)) return refuse(400, 'null is not allowed');
        assets = [...assets, asset('new', '${target['name']}', '${body['kind']}', body['value']! as int)];
        return json({'accountId': 'new'}, 201);
      case ('DELETE', [final id]):
        assets = assets.where((row) => row['accountId'] != id).toList();
      case ('POST', [final id, 'close' || 'reopen']):
        assets = [
          for (final row in assets)
            row['accountId'] == id ? {...row, 'closedOn': parts.last == 'close' ? body!['date'] : null} : row,
        ];
      case ('PUT', [_]) || ('POST', [_, 'values']) || ('DELETE', [_, 'values', _]):
        break;
      default:
        return refuse(404, 'Not found');
    }
    return http.Response('', 204);
  }

  static Map<String, Object?> holding(String id, String name, String kind, int units, int price, int invested) {
    final value = units * price ~/ 1000000;
    return {
      'id': id,
      'kind': kind,
      'canEdit': true,
      'spaceId': space,
      'spaceName': 'Private',
      'accountId': kind == 'fund' ? fund : demat,
      'account': kind == 'fund' ? 'Groww' : 'Zerodha',
      'provider': kind == 'fund' ? 'Nippon India' : null,
      'broker': kind == 'fund' ? null : 'zerodha',
      'holder': null,
      'name': name,
      'isin': 'INF000000001',
      'folio': kind == 'fund' ? '4821' : '',
      'units': units,
      'price': price,
      'priceDate': _in(-1),
      'value': value,
      'invested': invested,
      'gain': value - invested,
      'yearlyReturn': 12.4,
      'statementTo': _in(-20),
    };
  }

  Map<String, Object?> _category(Object? kind, List<Map<String, Object?>> rows) {
    final held = rows.where((row) => row['closedOn'] == null);
    int? sum(String key) =>
        held.any((row) => row[key] == null) ? null : held.fold(0, (sum, row) => sum! + (row[key]! as int));
    return {
      'kind': kind,
      'count': held.length,
      for (final key in ['value', 'invested', 'gain']) key: sum(key),
      'yearlyReturn': null,
    };
  }

  http.Response _invest(String method, String path, Map<String, Object?>? body) {
    final [_, ...parts] = path.split('/');
    switch ((method, parts)) {
      case ('GET', []):
        final holdings = [
          holding('index', 'Nifty 50 Index Fund, Direct Growth', 'fund', 4123450, 1856700, 6500000),
          holding('infy', 'INFY', 'stock', 250000, 15825000, 3200000),
        ];
        final value = holdings.fold(202500000, (sum, row) => sum + (row['value']! as int));
        return json({
          'holdings': holdings,
          'categories': [
            for (final kind in {
              for (final row in assets)
                if (!'${row['kind']}'.endsWith('_loan')) row['kind'],
            })
              _category(kind, [
                for (final row in assets)
                  if (row['kind'] == kind) row,
              ]),
            for (final row in holdings)
              {
                'kind': row['kind'],
                'count': 1,
                for (final key in ['value', 'invested', 'gain', 'yearlyReturn']) key: row[key],
              },
          ],
          'value': value,
          'invested': 209700000,
          'gain': value - 209700000,
          'yearlyReturn': 11.9,
          'dailyPrices': true,
        });
      case ('GET', ['holdings', _]):
        return json([
          for (final (id, days, type, amount, units) in [
            ('h3', -10, 'payout', 45000, null),
            ('h2', -40, 'split', null, 200000),
            ('h1', -400, 'buy', 3200000, 50000),
          ])
            {
              'id': id,
              'date': _in(days),
              'type': type,
              'text': type == 'payout' ? 'Interim dividend' : '',
              'amount': amount,
              'units': units,
              'price': null,
              'byHand': type == 'split',
            },
        ]);
      case ('GET', ['holdings', _, 'tax']):
        Map<String, Object?> part(int gain) => {
          'units': 100000,
          'cost': 2000000,
          'value': 2000000 + gain,
          'gain': gain,
        };
        return json({
          'short': part(300000),
          'long': part(900000),
          'shortRate': 2080,
          'longRate': 1300,
          'exempt': 900000,
          'tax': 62400,
          'left': 39500000,
          'next': {'date': _in(40), 'units': 100000, 'gain': 300000, 'saves': 62400},
        });
      case ('POST', ['entries']):
        return http.Response('', 201);
      case ('PUT', ['prices']) || ('DELETE', ['holdings', _, 'entries', _]):
        return http.Response('', 204);
    }
    return refuse(404, 'Not found');
  }

  http.Response _loan(String method, String path, Map<String, Object?>? body) {
    final [_, ...parts] = path.split('/');
    switch ((method, parts)) {
      case ('GET', []):
        return json({
          'loans': [
            {
              'accountId': loan,
              'name': 'Home loan',
              'spaceId': space,
              'kind': 'home_loan',
              'provider': 'SBI',
              'owed': 240000000,
              'valueDate': _in(-30),
              'rate': 850,
              'emi': 2500000,
              'plan': {'months': 163, 'interest': 165000000},
              'endsOn': _in(4960),
              'start': {'amount': 300000000, 'date': _in(-700)},
            },
          ],
          'spare': [
            {'accountId': bank, 'account': 'HDFC Savings', 'spaceId': space, 'amount': 5000000},
          ],
        });
      case ('GET', [_, 'steps']):
        return json([
          for (var i = 1; i <= 163; i++)
            {
              'date': _in(i * 30),
              'interest': 1700000 - i * 10000,
              'principal': 800000 + i * 10000,
              'left': 240000000 - i * 1470000,
            },
        ]);
      case ('GET', [_, 'payments']):
        return json([
          {'id': 'p1', 'date': _in(-30), 'description': 'EMI', 'amount': 2500000, 'kind': 'emi', 'canEdit': true},
        ]);
      case ('POST', [_, 'prepayment']):
        final once = body!['once']! as int;
        return json({
          'result': {
            'now': {'months': 163, 'interest': 165000000},
            'then': {'months': 155, 'interest': 165000000 - once * 2},
            'emi': 2500000,
            'fee': 0,
            'saved': once * 2,
            'monthsSaved': 8,
          },
          'later': [
            for (final months in [0, 12, 24]) {'afterMonths': months, 'saved': once * 2 - months * 100000},
          ],
        });
    }
    return refuse(404, 'Not found');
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
    'name': person.name,
    'email': 'asha@example.test',
    'role': 'admin',
    'mustChangePassword': mustChangePassword,
    'twoFactor': person.hasTwoFactor ?? needsCode,
    'spaces': [
      {'id': space, 'name': 'Private', 'kind': 'private', 'role': 'owner'},
      if (hasFamily) {'id': family, 'name': 'Rao family', 'kind': 'family', 'role': 'owner'},
      for (final (index, name) in joined.indexed)
        {'id': '01890000-0000-7000-8000-0000000001${index + 10}', 'name': name, 'kind': 'family', 'role': 'editor'},
    ],
    'features': {
      'bills': hasPlans,
      'budgets': hasPlans,
      'goals': hasPlans,
      'investments': hasPlans,
      'vault': hasPlans,
      'rewards': hasPlans,
      'splitting': hasPlans,
      'handover': hasPlans,
      'family_spaces': hasPlans,
      'messages': hasPlans,
      'reports': hasPlans,
      'checks': hasPlans,
      'brokers': hasPlans,
      'gmail': hasPlans,
      'ai': hasPlans,
      'api': hasPlans,
    },
    'muted': person.muted,
    'reminders': person.reminders,
    'country': person.country,
    'currency': person.currency,
  };

  Map<String, Object?> get _today => {
    'income': 14500000,
    'spent': 4218050,
    'saved': 1500000,
    'stillDue': 320000,
    'left': 8461950,
    'dues': [
      {
        'billId': 'broadband',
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
