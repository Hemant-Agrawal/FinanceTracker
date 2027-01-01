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
    'check': {'date': '2026-12-31', 'bank': 10000000, 'app': 5037000},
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
    ('POST', ['statements']) => FakeServer.json({'id': 's9'}, 201),
    _ => null,
  };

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
