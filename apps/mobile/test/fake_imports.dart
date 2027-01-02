import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/phone_files.dart';

import 'fake_server.dart';

/// What the [FakeServer] makes of a statement, and the reader on the phone, which needs a real phone.
class FakeImports {
  /// Empty while no admin set one up.
  Map<String, Object?>? model;
  bool canScan = false;
  List<Map<String, Object?>> past = [];

  /// Everything in the file came in before.
  bool isKnown = false;
  String? category;
  final reader = FakeReader();

  /// Whether the statement prints a balance.
  bool hasBalance = true;

  /// A server of a version that does not say what is here already.
  bool isOlder = false;

  /// Files of funds and stocks that came in.
  List<Map<String, Object?>> pastHoldings = [];

  static const _mapping = {
    'headerLine': 0,
    'date': 0,
    'dateOrder': 'dmy',
    'description': 1,
    'moneyOut': 2,
    'moneyIn': 3,
    'amount': null,
    'direction': null,
    'spendingIsPositive': false,
    'balance': 4,
  };

  static Map<String, Object?> _row(
    int line,
    String description,
    int amount, {
    String date = '2026-12-30',
    String status = 'new',
    String category = 'Groceries',
    bool isSure = true,
    bool isBefore = false,
  }) => {
    'line': line,
    'date': date,
    'description': description,
    'bankText': 'UPI-${description.toUpperCase()}-EXAMPLE@UPI',
    'amount': amount,
    'status': status,
    'similar': status == 'similar' ? {'transactionId': 't1', 'date': date, 'description': 'Lunch'} : null,
    'suggestion': {'category': category},
    'isSure': isSure,
    'byRule': false,
    'payee': description,
    'beforeBalance': isBefore,
  };

  Map<String, Object?> _preview(Map<String, Object?> body) => {
    'columns': ['Date', 'Narration', 'Debit', 'Credit', 'Balance'],
    'mapping': body['mapping'] ?? _mapping,
    'leftOut': 2,
    'rows': [
      if (!isKnown) ...[
        _row(2, 'Corner Shop', -25000, isSure: false, category: 'Other spending'),
        _row(3, 'Corner Shop', -12000, isSure: false, category: 'Other spending'),
        _row(4, 'Swiggy', -45000, status: 'similar', category: 'Eating out'),
        _row(5, 'Salary', 5000000, category: 'Salary'),
        _row(6, 'Old Bookshop', -30000, date: '2026-11-02', category: 'Shopping', isBefore: true),
      ],
      _row(7, 'Blinkit', -9900, status: 'imported'),
    ],
    'balanceDate': '2026-12-01',
    'currency': {'currency': 'INR', 'decimals': 2},
    'check': !hasBalance ? null : {'date': '2026-12-31', 'bank': 10000000, 'app': 5037000},
  };

  http.Response? answer(http.Request request, Map<String, Object?>? body) => switch ((
    request.method,
    request.url.pathSegments.skip(1).toList(),
  )) {
    ('GET', ['imports', 'reader']) => FakeServer.json({'reader': model, 'canScan': canScan}),
    ('POST', ['imports', 'scan']) => FakeServer.json({'width': 10, 'height': 10, 'words': <Object>[]}),
    ('POST', ['imports', 'read']) => FakeServer.json({
      'rows': [
        {'date': '2026-12-30', 'description': 'Corner Shop', 'direction': 'out', 'amount': '250.00', 'balance': null},
      ],
      'leftOut': 1,
      'doubts': ['2026-12-30'],
    }),
    ('GET', ['imports']) => FakeServer.json(past),
    ('POST', ['imports', 'preview']) => FakeServer.json(_preview(body!)),
    ('POST', ['imports', 'suggest']) => FakeServer.json({'category': category}),
    ('POST', ['imports']) => _run(body!),
    ('DELETE', ['imports', final id]) => () {
      past.removeWhere((item) => item['id'] == id);
      return http.Response('', 204);
    }(),
    ('GET', ['investments', 'statements']) => FakeServer.json(pastHoldings),
    ('GET', ['investments', 'trades']) => FakeServer.json(const <Object>[]),
    ('POST', ['investments', 'statements', 'preview']) => FakeServer.json(_cas),
    ('POST', ['investments', 'statements', 'demat', 'read']) => FakeServer.json({
      'date': '2026-11-30',
      'demats': [
        {'ending': '5678', 'count': 3, 'value': 1256000},
      ],
      'folios': {'count': 1, 'value': 4421624},
      'unread': ['SUSPENDED LIMITED'],
    }),
    ('POST', ['investments', 'statements', 'demat', 'preview']) => FakeServer.json(_demat),
    ('POST', ['investments', 'statements', 'demat']) => _keep({'count': 2}),
    ('POST', ['investments', 'statements']) => _keep({'funds': (body!['indexes']! as List).length, 'entries': 9}),
    ('POST', ['investments', 'trades', 'preview']) => FakeServer.json(_trades(body!)),
    ('POST', ['investments', 'trades']) => _keep({'stocks': (body!['keys']! as List).length, 'trades': 7}),
    ('DELETE', ['investments', 'imports', final id]) => () {
      pastHoldings.removeWhere((item) => item['id'] == id);
      return http.Response('', 204);
    }(),
    ('POST', ['statements']) => FakeServer.json({'id': 's9'}, 201),
    _ => null,
  };

  http.Response _keep(Map<String, Object?> result) {
    final id = 'h${pastHoldings.length + 1}';
    pastHoldings.insert(0, {
      'id': id,
      'account': 'Zerodha',
      'to': '2026-11-30',
      'createdAt': '2026-12-31T06:30:00.000Z',
      'canUndo': true,
      'fileId': null,
    });
    return FakeServer.json({'id': id, ...result}, 201);
  }

  Map<String, Object?> _scheme(int index, String name, int value, {int lines = 0, int? before, String? problem}) => {
    'index': index,
    'name': name,
    'isin': 'INF000X01AA1',
    'folio': '0001',
    'units': value == 0 ? 0 : 7590770,
    'price': 582500,
    'value': value,
    'newEntries': lines,
    if (!isOlder) ...{'before': before, 'after': value == 0 ? 0 : 7590770},
    'problem': problem,
  };

  Map<String, Object?> get _cas => {
    'from': '2024-04-01',
    'to': '2026-12-24',
    'schemes': [
      _scheme(0, 'Example Flexi Cap Fund - Direct Plan - Growth', 4421624, lines: 8, before: 7000000),
      _scheme(1, 'Example Liquid Fund', 0, lines: 1),
      _scheme(2, 'Example Small Cap Fund', 120000, problem: 'The units do not add up on 2026-09-10.'),
    ],
  };

  static Map<String, Object?> _item(String name, int units, int before, int value, String status) => {
    'isin': 'INE000X01AA1',
    'name': name,
    'units': units,
    'before': before,
    'value': value,
    'status': status,
  };

  static final _demat = {
    'date': '2026-11-30',
    'items': [
      _item('DEMO BANK LIMITED', 100000, 0, 410500, 'new'),
      _item('EXAMPLE GOLD ETF', 155000, 105000, 96300, 'changed'),
      _item('TRIAL TECHNOLOGIES', 30000, 20000, 300000, 'differs'),
    ],
  };

  Map<String, Object?> _trades(Map<String, Object?> body) {
    final isFixed = (body['extras']! as List).isNotEmpty;
    Map<String, Object?> stock(String symbol, int units, int trades, [String? problem]) => {
      'key': symbol.toLowerCase(),
      'symbol': symbol,
      'isin': null,
      'trades': 5,
      'newTrades': trades,
      if (!isOlder) ...{'isNew': symbol != 'INFY', 'before': symbol == 'INFY' ? 20000 : null},
      'units': units,
      'problem': problem,
    };
    return {
      'mapping':
          body['mapping'] ??
          {
            'headerLine': 0,
            'date': 1,
            'dateOrder': 'ymd',
            'symbol': 0,
            'isin': null,
            'side': 2,
            'quantity': 3,
            'price': 4,
            'amount': null,
            'charges': null,
            'tradeId': null,
          },
      'columns': ['Symbol', 'Trade Date', 'Trade Type', 'Quantity', 'Price'],
      'leftOut': 3,
      'stocks': [
        stock('INFY', 120000, 5),
        stock('TCS', 0, 0),
        stock(
          'DEMOBANK',
          isFixed ? 100000 : 0,
          2,
          isFixed ? null : 'More was sold on 2026-10-05 than was there. A split or bonus may be missing.',
        ),
      ],
    };
  }

  http.Response _run(Map<String, Object?> body) {
    final choices = (body['choices']! as List).cast<Map<String, Object?>>();
    final added = choices.where((choice) => choice['action'] == 'add').length;
    past.insert(0, {
      'id': 'b${past.length + 1}',
      'account': 'HDFC Savings',
      'fileName': body['fileName'],
      'createdAt': '2026-12-31T06:30:00.000Z',
      'by': 'Asha',
      'added': added,
      'canUndo': true,
      'fileId': null,
    });
    return FakeServer.json({'batchId': past.first['id'], 'added': added, 'linked': choices.length - added}, 201);
  }
}

class FakeReader implements FileReader {
  String kind = 'money';
  String? accountId = FakeServer.bank;

  /// Opens the file, when it needs one.
  String? password;

  /// What goes wrong when the rows are read.
  ReaderFailure? failure;
  List<String> pictures = [];
  List<String> doubts = [];
  Map<String, Object?> receipt = {'amount': '249.50', 'date': null, 'shop': 'Corner Shop'};

  /// What was asked for, in order.
  final asked = <String>[];

  @override
  Future<Object?> run(String task, Map<String, Object?> given, {PhoneFile? file}) async {
    asked.add(task);
    // As the page on the phone gets it.
    final plain = jsonDecode(jsonEncode(given)) as Map<String, Object?>;
    return switch (task) {
      'recognise' => _recognise((plain['passwords']! as List).cast()),
      'open' => failure != null ? throw failure! : {'text': 'Date,Narration\n30/12/2026,Corner Shop', 'doubts': doubts},
      'content' => {
        'text': pictures.isEmpty ? 'STATEMENT OF ACCOUNT\n30/12/2026 CORNER SHOP 250.00' : null,
        'pictures': pictures,
      },
      'scan' => {'text': 'Date,Narration\n30/12/2026,Corner Shop', 'doubts': doubts, 'hasBalance': true},
      'receipt' => receipt,
      'holdings' => ['MADE UP ${plain['kind']}'],
      'passbook' => {'day': '2026-03-31', 'value': 18057500, 'invested': null},
      'trades' => 'Symbol,Trade Date\nINFY,2026-12-01',
      'parts' => [plain['text']],
      'table' => 'Date,Narration\n2026-12-30,Corner Shop',
      _ => throw StateError('Unknown task $task'),
    };
  }

  Map<String, Object?> _recognise(List<String> passwords) {
    final fits = password == null ? '' : passwords.where((one) => one == password).firstOrNull;
    if (fits == null) {
      final isFirst = passwords.every((one) => one.isEmpty);
      throw ReaderFailure(
        ReaderTrouble.password,
        isFirst ? 'This file needs its password.' : 'That password does not open this file. Try again.',
      );
    }
    return {
      'kind': kind,
      'isCard': false,
      'bank': 'HDFC Bank',
      'endings': ['1234'],
      'password': fits,
      'label': 'HDFC Bank 1234',
      'accountId': accountId,
    };
  }

  @override
  void close() {}
}
