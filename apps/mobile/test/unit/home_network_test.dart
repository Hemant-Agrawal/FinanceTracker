import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/home_address.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/api/server_route.dart';
import 'package:richebutler/services/money_service.dart';

import '../fake_server.dart';

final _main = ServerAddress.parse('https://money.example.com')!;
final _home = HomeAddress(
  address: ServerAddress.parse('http://192.168.1.20:7227')!,
  userId: 'u1',
  key: FakeServer.homeKey,
);

void main() {
  group('with an address at home', () {
    late FakeServer server;
    late Api api;
    setUp(() {
      server = FakeServer(origin: _main.origin)..isAtHome = true;
      api = Api(address: _main, http: server.client(), cookies: const {'ft.session': 'whole%3D'}, home: _home);
    });

    test('goes there with the login, and with the origin the server expects', () async {
      await MoneyService(api).accounts();
      await MoneyService(api).delete('t1');
      expect({for (final request in server.requests) request.url.origin}, {_home.address.origin});
      expect(server.requests.first.url.path, '/api/home-proof');
      expect(server.requests.first.headers, isNot(contains('cookie')));
      expect(server.requests.last.headers, containsPair('cookie', 'ft.session=whole%3D'));
      expect(server.requests.last.headers, containsPair('origin', _main.origin));
    });

    test('sends nothing to another computer that has the same address', () async {
      server.isStranger = true;
      await MoneyService(api).accounts();
      expect(server.atHome.map((request) => request.url.path), ['/api/home-proof']);
      expect(server.atHome.single.headers, isNot(contains('cookie')));
      expect('${server.atHome.single.url}', isNot(contains(FakeServer.homeKey)));
      expect(server.requests.last.url.origin, _main.origin);
    });

    test('asks again elsewhere when the phone left, but never sends a change twice', () async {
      await MoneyService(api).accounts();
      server.isAtHome = false;
      await MoneyService(api).accounts();
      expect(server.requests.last.url.origin, _main.origin);

      server.isAtHome = true;
      api.route.recheck();
      await MoneyService(api).accounts();
      expect(server.requests.last.url.origin, _home.address.origin);
      server
        ..isAtHome = false
        ..requests.clear();
      await expectLater(MoneyService(api).delete('t1'), throwsA(isA<RequestFailure>()));
      expect(server.log, ['DELETE /api/transactions/t1']);
      await MoneyService(api).delete('t1');
      expect(server.requests.last.url.origin, _main.origin);
    });
  });

  group('the way', () {
    var now = DateTime(2027);
    late List<Completer<String>> asked;
    late ServerRoute route;
    setUp(() {
      asked = [];
      route = ServerRoute(_main, home: _home, now: () => now, ask: (_) => (asked..add(Completer())).last.future);
    });
    Future<Way> pick(String? origin) {
      final way = route.pick();
      origin == null
          ? asked.last.completeError(const RequestFailure(FailureKind.unreachable))
          : asked.last.complete(origin);
      return way;
    }

    test('through home has to be shown again after a few seconds', () async {
      expect((await pick(_main.origin)).address, _home.address);
      now = now.add(const Duration(seconds: 9));
      expect((await route.pick()).address, _home.address);
      expect(asked, hasLength(1));
      now = now.add(const Duration(seconds: 1));
      expect((await pick(null)).address, _main);
      expect(asked, hasLength(2));
    });

    test('elsewhere is looked at again once in a while, without waiting for it', () async {
      expect((await pick(null)).address, _main);
      now = now.add(const Duration(minutes: 1));
      expect((await route.pick()).address, _main);
      asked.last.complete(_main.origin);
      await pumpEventQueue();
      expect((await route.pick()).address, _home.address);
      expect(asked, hasLength(2));
    });

    test('does not count when the network changed while the server was asked', () async {
      final way = route.pick();
      route.recheck();
      asked.single.complete(_main.origin);
      await pumpEventQueue();
      expect(asked, hasLength(2));
      asked.last.completeError(const RequestFailure(FailureKind.unreachable));
      expect((await way).address, _main);
    });

    test('does not wait long for an address where nothing answers', () async {
      final watch = Stopwatch()..start();
      expect((await route.pick()).address, _main);
      expect(watch.elapsed, lessThan(const Duration(seconds: 3)));
    });
  });
}
