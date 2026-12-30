import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/cookie_jar.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/services/money_service.dart';
import 'package:richebutler/services/server_service.dart';
import 'package:richebutler_api/api.dart' hide Category;

import '../fake_server.dart';

Matcher failsWith(FailureKind kind) => throwsA(isA<RequestFailure>().having((failure) => failure.kind, 'kind', kind));

void main() {
  group('an address', () {
    test('keeps only what belongs to the server', () {
      expect(ServerAddress.parse('https://Money.example.com/accounts?x=1#y')?.origin, 'https://money.example.com');
      expect(ServerAddress.parse('http://192.168.1.20:7227/')?.origin, 'http://192.168.1.20:7227');
      expect(ServerAddress.parse('https://money.example.com:443')?.origin, 'https://money.example.com');
      for (final wrong in ['', 'money', 'ftp://money.example.com', 'https://', 'https://me:pass@money.example.com']) {
        expect(ServerAddress.parse(wrong), isNull, reason: wrong);
      }
    });

    test('without a scheme is tried with encryption first', () {
      final found = ServerAddress.candidates(' money.local:7227 ').map((address) => address.origin);
      expect(found, ['https://money.local:7227', 'http://money.local:7227']);
      expect(ServerAddress.candidates('http://money.local'), hasLength(1));
      expect(ServerAddress.candidates('not an address'), isEmpty);
    });
  });

  group('looking for the server', () {
    Future<String> find(String typed, Future<http.Response> Function(http.Request request) answer) async =>
        (await ServerService(() => MockClient(answer)).find(typed)).origin;
    http.Response ready(_) => FakeServer.json({'needsSetup': false});

    test('falls back to plain http only when nothing answers with encryption', () async {
      final found = await find('money.local', (request) async {
        if (request.url.isScheme('https')) throw const SocketException('refused');
        return ready(request);
      });
      expect(found, 'http://money.local');
      await expectLater(
        find('money.local', (request) async {
          if (request.url.isScheme('https')) throw const HandshakeException('CERTIFICATE_VERIFY_FAILED');
          return ready(request);
        }),
        failsWith(FailureKind.certificate),
      );
    });

    test('follows a server that moved to https, but never away from it', () async {
      Future<http.Response> moved(http.Request request, String from, String to) async => request.url.isScheme(from)
          ? http.Response('', 301, headers: {'location': '$to://money.local/api/status'})
          : ready(request);
      expect(await find('http://money.local', (request) => moved(request, 'http', 'https')), 'https://money.local');
      await expectLater(
        find('https://money.local', (request) => moved(request, 'https', 'http')),
        failsWith(FailureKind.notUnderstood),
      );
    });

    test('tells another website and a new server apart', () async {
      await expectLater(
        find('https://money.local', (_) async => http.Response('<html>', 200, headers: {'content-type': 'text/html'})),
        failsWith(FailureKind.notUnderstood),
      );
      await expectLater(
        find('https://money.local', (_) async => FakeServer.json({'needsSetup': true})),
        throwsA(isA<NeedsSetup>()),
      );
    });
  });

  group('cookies', () {
    test('are kept, replaced and removed as the server says', () {
      final jar = CookieJar({'old': '1'}, isEncrypted: true);
      expect(jar.take(['session=a%3Db=; Path=/; HttpOnly', '__Secure-x=2; Secure; SameSite=Lax']), isTrue);
      expect(jar.header, 'old=1; session=a%3Db=; __Secure-x=2');
      expect(jar.take(['session=a%3Db=; Path=/']), isFalse);
      expect(jar.take(['session=; Max-Age=0', 'old=1; max-age=0']), isTrue);
      expect(jar.all, {'__Secure-x': '2'});
    });

    test('marked as secure are not taken without encryption', () {
      final jar = CookieJar({}, isEncrypted: false);
      expect(jar.take(['__Secure-x=2; Secure']), isFalse);
      expect(jar.header, isNull);
    });
  });

  group('a request', () {
    Api api(Future<http.Response> Function(http.Request request) answer, {void Function()? onSignedOut}) => Api(
      address: ServerAddress.parse('https://money.local')!,
      http: MockClient(answer),
      cookies: const {'session': 'secret'},
      onSignedOut: onSignedOut,
    );
    final entry = NewTransactionInput(
      type: EntryType.expense,
      accountId: 'a',
      category: 'Groceries',
      amount: 45050,
      date: '2026-12-30',
      description: 'Blinkit',
    );

    test('has the session, and the own address as origin of a change', () async {
      late http.Request sent;
      final service = MoneyService(
        api((request) async {
          sent = request;
          return FakeServer.json(request.method == 'POST' ? {'id': 'x'} : <Object>[]);
        }),
      );
      await service.accounts();
      expect(sent.headers['cookie'], 'session=secret');
      expect(sent.headers, isNot(contains('origin')));
      expect(sent.followRedirects, isFalse);

      await service.add(entry);
      expect(sent.headers['origin'], 'https://money.local');
      // Whole paise and a plain day, and nothing that was left empty.
      expect(jsonDecode(sent.body), {
        'type': 'expense',
        'accountId': 'a',
        'category': 'Groceries',
        'amount': 45050,
        'date': '2026-12-30',
        'description': 'Blinkit',
      });
    });

    test('says what went wrong', () async {
      Future<void> ask(Future<http.Response> Function(http.Request request) answer) =>
          MoneyService(api(answer)).accounts();
      await expectLater(ask((_) async => throw const SocketException('off')), failsWith(FailureKind.unreachable));
      await expectLater(ask((_) async => throw TimeoutException('slow')), failsWith(FailureKind.unreachable));
      await expectLater(ask((_) async => http.Response('<html>', 502)), failsWith(FailureKind.notUnderstood));
      await expectLater(ask((_) async => FakeServer.json([<String, Object>{}])), failsWith(FailureKind.notUnderstood));
      await expectLater(
        ask((_) async => FakeServer.refuse(409, 'Choose two different accounts.')),
        throwsA(
          isA<RequestFailure>().having((failure) => failure.message, 'message', 'Choose two different accounts.'),
        ),
      );
    });

    test('notices that the session is over', () async {
      var isOver = false;
      final service = MoneyService(
        api((_) async => FakeServer.refuse(401, 'Log in first.'), onSignedOut: () => isOver = true),
      );
      await expectLater(service.accounts(), failsWith(FailureKind.refused));
      expect(isOver, isTrue);
    });

    test('takes a value that only a newer server knows', () async {
      final account = {...FakeServer.account('a', 'New', 'bank', 1), 'kind': 'pension', 'holds': 'moon_rock'};
      final found = await MoneyService(api((_) async => FakeServer.json([account]))).accounts();
      expect(found.single.kind, AccountKind.unknownDefaultOpenApi);
    });
  });
}
