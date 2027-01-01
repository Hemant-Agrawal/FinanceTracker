import 'dart:convert';

import 'package:http/http.dart' as http;

import 'fake_server.dart';

/// Someone's own settings, notifications and history, and the programs that have access, as the [FakeServer] answers.
class FakePerson {
  FakePerson(this._server);

  final FakeServer _server;

  String name = 'Asha Rao';
  String? country = 'IN';
  String currency = 'INR';
  List<Object?> muted = [];
  Map<String, Object?> reminders = {'timezone': 'Asia/Kolkata', 'hour': 8, 'email': false, 'showAmounts': false};
  bool? hasTwoFactor;
  int logins = 3;
  String password = 'right-password';
  List<Map<String, Object?>> passkeys = [
    {'id': 'pk1', 'name': 'Laptop', 'createdAt': '2026-12-01T06:30:00.000Z'},
  ];
  List<Map<String, Object?>> notifications = [];
  List<Map<String, Object?>> history = [];
  List<Map<String, Object?>> assistants = [];
  List<Map<String, Object?>> requests = [];
  List<Map<String, Object?>> keys = [];

  static Map<String, Object?> notification(String id, String category, String title, {String? body, String? link}) => {
    'id': id,
    'category': category,
    'title': title,
    'body': body,
    'link': link,
    'createdAt': '2026-12-31T06:30:00.000Z',
    'read': false,
  };

  static Map<String, Object?> line(
    int id,
    String action, {
    String? name,
    String via = 'web',
    List<Map<String, Object?>> changes = const [],
  }) => {
    'id': id,
    'at': '2026-12-31T06:30:00.000Z',
    'via': via,
    'who': 'Asha Rao',
    'action': action,
    'spaceName': 'Private',
    'name': name,
    'count': null,
    'changes': changes,
  };

  static Map<String, Object?> request(String id, String title, {required int changes, String status = 'pending'}) => {
    'id': id,
    'title': title,
    'changes': [
      for (var i = 1; i <= changes; i++)
        {
          'label': 'Milk $i',
          'before': {'text': 'Other spending'},
          'after': {'amount': -12000 * i},
        },
    ],
    'note': null,
    'reason': 'You asked me to',
    'connection': 'Claude',
    'requestedBy': 'Asha Rao',
    'spaceName': 'Private',
    'status': status,
    'createdAt': '2026-12-31T06:30:00.000Z',
    'canDecide': status == 'pending',
    'canUndo': status == 'approved',
  };

  http.Response? answer(http.Request request, Map<String, Object?>? body) {
    http.Response done() => http.Response('', 204);
    http.Response remove(List<Map<String, Object?>> list, String id) {
      list.removeWhere((item) => item['id'] == id);
      return done();
    }

    http.Response withPassword(http.Response Function() change) =>
        body!['password'] == password ? change() : FakeServer.refuse(400, 'Invalid password');
    Map<String, Object?> page(List<Map<String, Object?>> rows, int total) => {
      'rows': rows,
      'total': total,
      'page': 1,
      'pageCount': 1,
    };
    final asked = request.url.queryParameters;
    return switch ((request.method, request.url.pathSegments.skip(1).toList())) {
      ('PUT', ['me', 'profile']) => () {
        name = body!['name']! as String;
        country = body['country'] as String?;
        currency = body['currency']! as String;
        return done();
      }(),
      ('PUT', ['me', 'picture']) => () {
        _server.picture = request.bodyBytes;
        return done();
      }(),
      ('DELETE', ['me', 'picture']) => () {
        _server.picture = null;
        return done();
      }(),
      ('PUT', ['me', 'reminders']) => () {
        reminders = body!;
        return done();
      }(),
      ('PUT', ['notifications', 'muted']) => () {
        muted = body!['muted']! as List<Object?>;
        return done();
      }(),
      ('GET', ['notifications', 'unread']) => FakeServer.json({
        'count': notifications.where((item) => item['read'] == false).length,
      }),
      ('POST', ['notifications', 'read-all']) => () {
        for (final item in notifications) {
          item['read'] = true;
        }
        return done();
      }(),
      ('GET', ['notifications']) => () {
        final rows = notifications.where((item) => asked['unread'] != 'true' || item['read'] == false).toList();
        return FakeServer.json(page(rows.take(int.parse(asked['pageSize']!)).toList(), rows.length));
      }(),
      ('PATCH', ['notifications', final id]) => () {
        notifications.firstWhere((item) => item['id'] == id)['read'] = body!['read'];
        return done();
      }(),
      ('GET', ['history']) => () {
        final areas = request.url.queryParametersAll['area'] ?? const [];
        final actions = request.url.queryParametersAll['searchActions'] ?? const [];
        final search = asked['search']?.toLowerCase();
        final rows = [
          for (final item in history)
            if (areas.isEmpty || areas.contains('${item['action']}'.split('.').first))
              if (asked['via'] == null || asked['via'] == item['via'])
                if (search == null ||
                    '${item['name']}'.toLowerCase().contains(search) ||
                    actions.contains(item['action']))
                  item,
        ];
        final before = int.tryParse(asked['before'] ?? '');
        final older = rows.where((item) => before == null || (item['id']! as int) < before);
        return FakeServer.json(page(older.take(int.parse(asked['pageSize']!)).toList(), rows.length));
      }(),
      ('GET', ['auth', 'list-sessions']) => FakeServer.json([
        for (var i = 0; i < logins; i++) {'id': 's$i'},
      ]),
      ('POST', ['auth', 'revoke-other-sessions']) => () {
        logins = 1;
        return FakeServer.json({'status': true});
      }(),
      ('POST', ['auth', 'change-password']) => () {
        if (body!['currentPassword'] != password) return FakeServer.refuse(400, 'Invalid password');
        password = body['newPassword']! as String;
        logins = 1;
        _server.mustChangePassword = false;
        return FakeServer.json({'token': 'x'});
      }(),
      ('POST', ['auth', 'two-factor', 'enable']) => withPassword(
        () => FakeServer.json({
          'totpURI': 'otpauth://totp/RicheButler:asha%40example.test?secret=MADEUPSECRET&issuer=RicheButler',
          'backupCodes': ['made-up-1', 'made-up-2'],
        }),
      ),
      ('POST', ['auth', 'two-factor', 'generate-backup-codes']) => withPassword(
        () => FakeServer.json({
          'backupCodes': ['newer-1', 'newer-2'],
        }),
      ),
      ('POST', ['auth', 'two-factor', 'disable']) => withPassword(() {
        hasTwoFactor = false;
        return FakeServer.json({'status': true});
      }),
      ('GET', ['auth', 'passkey', 'list-user-passkeys']) => FakeServer.json(passkeys),
      ('POST', ['auth', 'passkey', 'delete-passkey']) => withPassword(() {
        passkeys.removeWhere((item) => item['id'] == body!['id']);
        return FakeServer.json({'status': true});
      }),
      ('GET', ['export', 'transactions.csv']) => http.Response.bytes(
        utf8.encode('Date,Description\n2026-12-31,Blinkit ₹\n'),
        200,
        headers: {'content-type': 'text/csv; charset=utf-8'},
      ),
      ('GET', ['export', 'everything.json']) => FakeServer.json({'version': 1}),
      ('GET', ['assistants']) => FakeServer.json(assistants),
      ('POST', ['assistants']) => () {
        assistants.add(_access(body!));
        return FakeServer.json({'id': body['name'], 'token': 'made-up-token', 'url': '${_server.origin}/mcp'}, 201);
      }(),
      ('GET', ['assistants', 'requests']) => FakeServer.json(requests),
      ('POST', ['assistants', 'requests', final id, 'decide']) => () {
        requests.firstWhere((item) => item['id'] == id).addAll({
          'status': body!['approve'] == true ? 'approved' : 'rejected',
          'canDecide': false,
          'canUndo': body['approve'],
        });
        return done();
      }(),
      ('POST', ['assistants', 'requests', final id, 'undo']) => () {
        requests.firstWhere((item) => item['id'] == id).addAll({'status': 'undone', 'canUndo': false});
        return done();
      }(),
      ('DELETE', ['assistants', final id]) => remove(assistants, id),
      ('GET', ['api-keys']) => FakeServer.json(keys),
      ('POST', ['api-keys']) => () {
        keys.add(_access(body!));
        return FakeServer.json({'id': body['name'], 'token': 'made-up-key', 'url': '${_server.origin}/api/v1'}, 201);
      }(),
      ('DELETE', ['api-keys', final id]) => remove(keys, id),
      _ => null,
    };
  }

  static Map<String, Object?> _access(Map<String, Object?> body) => {
    'id': body['name'],
    'name': body['name'],
    'access': body['access'],
    'spaces': ['Private'],
    'createdAt': '2026-12-31T06:30:00.000Z',
    'lastUsedAt': null,
  };
}
