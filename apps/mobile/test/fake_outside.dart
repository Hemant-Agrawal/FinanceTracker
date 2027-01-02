import 'package:http/http.dart' as http;
import 'package:richebutler_api/api.dart' show DematStatus;

import 'fake_server.dart';

/// Brokers, Gmail and files of Wallet, as the [FakeServer] answers about them.
class FakeOutside {
  List<Map<String, Object?>> brokers = [];
  Map<String, Object?>? gmail;
  List<Map<String, Object?>> mailed = [];

  /// What the server makes of a statement from the mail.
  Map<String, Object?> reading = {
    'status': 'imported',
    'doubts': <String>[],
    'imports': ['h7'],
  };

  static Map<String, Object?> broker(String id, String broker, {String? lastReadAt}) => {
    'id': id,
    'broker': broker,
    'accountId': FakeServer.demat,
    'account': 'Zerodha',
    'lastReadAt': lastReadAt,
  };

  static Map<String, Object?> statement({String status = 'found', List<String> doubts = const []}) => {
    'id': 'm1',
    'sender': 'cdslstatement.com',
    'receivedAt': '2026-12-31T06:30:00.000Z',
    'status': status,
    'doubts': doubts,
  };

  static const _read = {
    'date': '2026-12-30',
    'holdings': [
      {'isin': 'INE000X01AA1', 'symbol': 'DEMOBANK', 'units': 50000, 'cost': 50000, 'price': null},
    ],
    'leftOut': ['ODDLOT'],
  };

  static final _preview = {
    'date': '2026-12-30',
    'items': [
      {
        'isin': 'INE000X01AA1',
        'name': 'DEMOBANK',
        'units': 50000,
        'before': 0,
        'value': 60000,
        'status': DematStatus.new_.toJson(),
      },
    ],
  };

  static Map<String, Object?> _account(String name, int total, {String currency = 'INR', int? rate}) => {
    'key': name.toLowerCase(),
    'name': name,
    'currency': currency,
    'decimals': 2,
    'rows': 1200,
    'total': total,
    'suggestion': null,
    'rate': rate,
  };

  static final _wallet = {
    'from': '2021-01-04',
    'to': '2026-12-30',
    'rows': 3610,
    'leftOut': 2,
    'transfers': 40,
    'labelled': 1,
    'accounts': [
      {..._account('Savings', 8123450), 'suggestion': FakeServer.bank},
      _account('Visa card', -250000),
      _account('Travel', 5000, currency: 'USD', rate: 92900000),
    ],
    'categories': [
      {'key': 'pets', 'name': 'Pets', 'kind': 'expense', 'rows': 12, 'suggestion': null, 'isMoved': false},
      {
        'key': 'moved',
        'name': 'Transfer',
        'kind': 'expense',
        'rows': 3,
        'suggestion': 'Other spending',
        'isMoved': true,
      },
    ],
  };

  static final _check = {
    'added': 3500,
    'imported': 0,
    'accounts': [
      {'key': 'visa card', 'added': 120},
    ],
    'newCategories': ['Pets'],
    'similar': [
      {
        'line': 14,
        'date': '2026-12-30',
        'description': 'Lunch',
        'account': 'Savings',
        'amount': -45000,
        'currency': 'INR',
        'decimals': 2,
        'like': {'date': '2026-12-30', 'description': 'Swiggy'},
      },
    ],
  };

  http.Response? answer(http.Request request, Map<String, Object?>? body) {
    http.Response done() => http.Response('', 204);
    return switch ((request.method, request.url.pathSegments.skip(1).toList())) {
      ('GET', ['brokers']) => FakeServer.json(brokers),
      ('POST', ['brokers']) => () {
        brokers.add(broker('b${brokers.length + 1}', '${body!['broker']}'));
        return FakeServer.json({'id': brokers.last['id']}, 201);
      }(),
      ('DELETE', ['brokers', final id]) => () {
        brokers.removeWhere((item) => item['id'] == id);
        return done();
      }(),
      ('POST', ['brokers', _, 'login']) => FakeServer.json({
        'url': 'https://broker.example.test/login?state=${body!['state']}',
      }),
      ('POST', ['brokers', _, 'read']) => FakeServer.json(_read),
      ('POST', ['brokers', _, 'preview']) => FakeServer.json(_preview),
      ('POST', ['brokers', _, 'import']) => FakeServer.json({'id': 'h8', 'count': 1}, 201),
      ('GET', ['gmail']) => FakeServer.json({'connection': gmail}),
      ('POST', ['gmail']) => FakeServer.json({
        'url':
            'https://accounts.google.com/o/oauth2/v2/auth?state=made-up&redirect_uri=http%3A%2F%2F127.0.0.1%3A47227%2F',
      }),
      ('POST', ['gmail', 'finish']) => () {
        gmail = {'email': 'asha@example.test', 'lastSyncAt': null, 'problem': null};
        return done();
      }(),
      ('POST', ['gmail', 'sync']) => done(),
      ('DELETE', ['gmail']) => () {
        gmail = null;
        return done();
      }(),
      ('GET', ['gmail', 'statements']) => FakeServer.json(mailed),
      ('GET', ['gmail', 'statements', _, 'file']) => http.Response('%PDF-made up', 200),
      ('POST', ['gmail', 'statements', final id, 'read']) => () {
        if (reading['status'] == 'imported') {
          mailed.removeWhere((item) => item['id'] == id);
        } else {
          mailed = [statement(status: 'held', doubts: (reading['doubts']! as List).cast())];
        }
        return FakeServer.json(reading);
      }(),
      ('POST', ['gmail', 'statements', final id, 'close']) => () {
        mailed.removeWhere((item) => item['id'] == id);
        return done();
      }(),
      ('POST', ['imports', 'wallet', 'read']) => FakeServer.json(_wallet),
      ('POST', ['imports', 'wallet', 'check']) => FakeServer.json(_check),
      ('POST', ['imports', 'wallet']) => FakeServer.json({'batchId': 'w1', 'added': 3501, 'linked': 0}, 201),
      _ => null,
    };
  }
}
