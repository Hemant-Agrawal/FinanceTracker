import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' show Rect;

import 'package:http/http.dart' as http;
import 'package:richebutler/services/phone_files.dart';

import 'fake_server.dart';

/// What waits for a look, and the files and statements of the [FakeServer].
class FakeFiles {
  FakeFiles(this.server);

  final FakeServer server;

  List<Map<String, Object?>> messages = [];
  final files = <String, List<Map<String, Object?>>>{};
  List<Map<String, Object?>> statements = [];
  List<Map<String, Object?>> passwords = [];

  /// The transaction that came from the first statement.
  static const imported = 't50';

  /// A picture of one point.
  static final picture = base64Decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  );

  void waiting() {
    messages = [
      _message('m1', 'Fresh Fields', -450000, ending: '1234', doubt: 'large', accountId: FakeServer.bank),
      _message('m2', 'tea@upi', -7000, ending: '9999'),
      _message('m3', 'Example Stores', -12000),
    ];
    for (final (index, name) in [(0, 'Blinkit'), (1, 'Salary'), (4, 'Namma Metro 5')]) {
      server.rows[index] = {
        ...server.rows[index],
        'needsReview': true,
        'addedBy': 'import',
        'bankText': 'UPI-${name.toUpperCase()}-EXAMPLE@UPI-635200000001',
      };
    }
  }

  void kept() {
    statements = [
      {
        'id': 's1',
        'name': 'HDFC December 2026.pdf',
        'type': 'application/pdf',
        'size': 182000,
        'isLocked': true,
        'createdAt': '2026-12-31T06:30:00.000Z',
        'accounts': [
          {'id': FakeServer.bank, 'name': 'HDFC Savings'},
        ],
        'from': '2026-12-01',
        'to': '2026-12-31',
      },
      {
        'id': 's2',
        'name': 'Card.csv',
        'type': 'text/csv',
        'size': 2000,
        'isLocked': false,
        'createdAt': '2026-12-20T06:30:00.000Z',
        'accounts': [
          {'id': FakeServer.card, 'name': 'ICICI Credit Card'},
        ],
        'from': null,
        'to': '2026-12-18',
      },
    ];
    passwords = [_password('p1', 'HDFC Bank', hasPassword: true), _password('p2', 'CAS', hint: 'PAN in small letters')];
    final at = server.rows.indexWhere((row) => row['id'] == imported);
    server.rows[at] = {...server.rows[at], 'addedBy': 'import'};
  }

  static Map<String, Object?> _message(
    String id,
    String payee,
    int amount, {
    String? ending,
    String? doubt,
    String? accountId,
  }) => {
    'id': id,
    'date': '2026-12-30',
    'amount': amount,
    'payee': payee,
    'ending': ending,
    'doubt': doubt,
    'accountId': accountId,
  };

  static Map<String, Object?> _password(String id, String label, {String? hint, bool hasPassword = false}) => {
    'id': id,
    'label': label,
    'hint': hint,
    'hasPassword': hasPassword,
    'savedAt': '2026-12-31T06:30:00.000Z',
  };

  Iterable<Map<String, Object?>> get _unsure => server.rows.where((row) => row['needsReview'] == true);

  http.Response? answer(http.Request request, Map<String, Object?>? body) {
    final done = http.Response('', 204);
    http.Response without(List<Map<String, Object?>> list, String id) {
      list.removeWhere((item) => item['id'] == id);
      return done;
    }

    http.Response right(String? id) {
      for (final row in server.rows) {
        if (id != null && row['id'] != id) continue;
        row['needsReview'] = false;
        if (body!['category'] case final category?) row['category'] = category;
      }
      return id == null ? FakeServer.json({'count': 0}) : done;
    }

    return switch ((request.method, request.url.pathSegments.skip(1).toList())) {
      ('GET', ['review', 'count']) => FakeServer.json({'count': _unsure.length + messages.length}),
      ('POST', ['review', 'all']) => right(null),
      ('POST', ['review', final id]) => right(id),
      ('GET', ['messages']) => FakeServer.json(messages),
      ('POST', ['messages', final id, 'account']) => () {
        without(messages, id);
        return FakeServer.json({'count': 1});
      }(),
      ('DELETE', ['messages', final id]) => without(messages, id),
      ('GET', ['transactions', final id, 'files']) => FakeServer.json(files[id] ?? const []),
      ('POST', ['transactions', final id, 'files']) => _add(id, request),
      ('GET', ['files', _]) => http.Response.bytes(picture, 200),
      ('DELETE', ['files', final id]) => () {
        for (final list in files.values) {
          without(list, id);
        }
        return done;
      }(),
      ('GET', ['transactions', final id, 'statement']) => FakeServer.json({
        'statement': id != imported || statements.isEmpty
            ? null
            : {'id': statements.first['id'], 'name': statements.first['name'], 'isLocked': true},
      }),
      ('GET', ['statements']) => FakeServer.json([
        for (final item in statements)
          if (request.url.queryParameters['account'] case final account
              when account == null || (item['accounts']! as List<Map<String, Object?>>).first['id'] == account)
            item,
      ]),
      ('GET', ['statements', _]) => http.Response.bytes(utf8.encode('%PDF-made up'), 200),
      ('DELETE', ['statements', final id]) => without(statements, id),
      ('GET', ['file-passwords']) => FakeServer.json(passwords),
      ('POST', ['file-passwords']) => () {
        passwords.add(
          _password(
            'p${passwords.length + 1}',
            '${body!['label']}',
            hint: body['hint'] as String?,
            hasPassword: body['password'] != null,
          ),
        );
        return FakeServer.json({'id': 'new'}, 201);
      }(),
      ('POST', ['file-passwords', 'open']) => FakeServer.json([
        {'id': 'p1', 'password': 'made-up 12'},
      ]),
      ('DELETE', ['file-passwords', final id]) => without(passwords, id),
      _ => null,
    };
  }

  http.Response _add(String id, http.Request request) {
    final isPdf = utf8.decode(request.bodyBytes, allowMalformed: true).startsWith('%PDF');
    files.putIfAbsent(id, () => []).add({
      'id': 'f${files[id]!.length + 1}',
      'name': request.url.queryParameters['name'],
      'type': isPdf ? 'application/pdf' : 'image/png',
      'size': request.bodyBytes.length,
      'createdAt': '2026-12-31T06:30:00.000Z',
    });
    return FakeServer.json({'id': 'f'}, 201);
  }
}

/// A phone on which someone chooses what the test says.
class FakePhone implements PhoneFiles {
  PhoneFile? photo = PhoneFile('receipt.png', FakeFiles.picture);
  PhoneFile? pdf = PhoneFile('warranty.pdf', Uint8List.fromList(utf8.encode('%PDF-made up')));
  PhoneFile? statement;
  PhoneFileProblem? problem;

  /// What was opened in the browser.
  final links = <Uri>[];

  /// The code a login at a broker ends with. Empty when it was not finished.
  String? brokerAnswer = 'once';

  String? logIn(Uri page, String state) =>
      page.queryParameters['state'] == state ? brokerAnswer : throw StateError('Another login');

  /// What was shown in other apps.
  final opened = <PhoneFile>[];

  Future<PhoneFile?> _give(PhoneFile? file) async => switch (problem) {
    final problem? => throw PhoneFileFailure(problem),
    _ => file,
  };

  @override
  Future<PhoneFile?> takePhoto() => _give(photo);

  @override
  Future<PhoneFile?> choosePhoto() => _give(photo);

  @override
  Future<PhoneFile?> choosePdf() => _give(pdf);

  @override
  Future<PhoneFile?> chooseStatement() => _give(statement);

  @override
  Future<void> open(PhoneFile file) async => opened.add((await _give(file))!);

  /// What was handed on, to be kept elsewhere.
  final shared = <PhoneFile>[];

  @override
  Future<void> share(PhoneFile file, {Rect? from}) async => shared.add((await _give(file))!);

  @override
  Future<void> forgetOpened() async => opened.clear();
}
