import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/app.dart';
import 'package:richebutler/pages/home_page.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/widgets/choice_tile.dart';

import 'fake_server.dart';

/// Where to put pictures of the screens: PICTURES=/tmp/pictures flutter test test/app_test.dart
final _pictures = Platform.environment['PICTURES'];
final _picture = GlobalKey();
const _lucide = 'packages/lucide_icons_flutter/assets/lucide.ttf';

void main() {
  setUpAll(() async {
    // The real letters, or nothing on the screen has the size it has on a phone.
    for (final (family, file) in [
      ('Anek Latin', 'AnekLatin'),
      ('Anek Latin Ext', 'AnekLatinExt'),
      ('Anek Devanagari', 'AnekDevanagari'),
      ('packages/lucide_icons_flutter/Lucide', null),
    ]) {
      final path = file == null ? _lucide : 'assets/fonts/$file.ttf';
      await (FontLoader(family)..addFont(rootBundle.load(path))).load();
    }
  });

  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  testWidgets('finds the server, warns about plain http, signs in and stays signed in', (tester) async {
    final server = FakeServer();
    await _open(tester, server);
    await _shoot(tester, 'server');
    await tester.enterText(find.byType(TextField), '192.168.1.20:7227');
    server.isOff = true;
    await _tap(tester, 'Continue');
    expect(find.byType(TextField), findsOneWidget);
    server.isOff = false;
    await _tap(tester, 'Continue');

    expect(find.textContaining('not encrypted'), findsOneWidget);
    await _shoot(tester, 'sign-in');
    await _signIn(tester, password: 'wrong');
    expect(find.byType(HomePage), findsNothing);
    await _signIn(tester, password: 'one-too-many');
    expect(find.textContaining('Wait an hour'), findsOneWidget);
    await _signIn(tester);
    expect(find.byType(HomePage), findsOneWidget);

    final saved = await const FlutterSecureStorage().read(key: 'server');
    expect(saved, contains('ft.session'));
    expect(saved, isNot(contains('right-password')));

    // Opened again later.
    await tester.pumpWidget(const SizedBox());
    await _open(tester, server);
    expect(find.byType(HomePage), findsOneWidget);
  });

  testWidgets('does not warn about a server with encryption', (tester) async {
    await _open(tester, FakeServer(origin: 'https://money.example.com'));
    await tester.enterText(find.byType(TextField), 'money.example.com');
    await _tap(tester, 'Continue');
    expect(find.textContaining('money.example.com'), findsOneWidget);
    expect(find.textContaining('not encrypted'), findsNothing);
  });

  testWidgets('asks for a code, and takes a backup code instead', (tester) async {
    final server = FakeServer(needsCode: true);
    await _connect(tester, server);
    await _signIn(tester);
    await _shoot(tester, 'code');
    await tester.enterText(find.byType(TextField), '000 000');
    await tester.testTextInput.receiveAction(TextInputAction.go);
    await tester.pumpAndSettle();
    expect(find.byType(HomePage), findsNothing);
    await _tap(tester, 'Use a backup code');
    await tester.enterText(find.byType(TextField), 'backup-1');
    await tester.testTextInput.receiveAction(TextInputAction.go);
    await tester.pumpAndSettle();
    expect(server.log, contains('POST /api/auth/two-factor/verify-backup-code'));
    expect(find.byType(HomePage), findsOneWidget);
  });

  testWidgets('sends someone with a password from an admin to the browser', (tester) async {
    final server = FakeServer(mustChangePassword: true);
    await _connect(tester, server);
    await _signIn(tester);
    expect(find.byType(HomePage), findsNothing);
    expect(find.textContaining(server.origin), findsWidgets);
    await _shoot(tester, 'own-password');
  });

  testWidgets('shows what the server says on every page', (tester) async {
    await _home(tester, FakeServer());
    expect(find.text('₹84,619.50'), findsOneWidget);
    expect(find.text('Broadband'), findsOneWidget);
    await _shoot(tester, 'today');
    await _tap(tester, 'Accounts');
    expect(find.text('₹1,25,000.50'), findsWidgets);
    expect(find.text('−₹8,450'), findsOneWidget);
    expect(find.text(r'$100'), findsOneWidget);
    await _shoot(tester, 'accounts');
    await tester.tap(find.text('HDFC Savings').last);
    await tester.pumpAndSettle();
    await _shoot(tester, 'account');
  });

  testWidgets('loads the next pages while someone scrolls, and tries again after a failure', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    await _shoot(tester, 'transactions');
    final list = find.byType(CustomScrollView).hitTestable();
    server.isOff = true;
    await tester.fling(list, const Offset(0, -3000), 8000);
    await tester.pumpAndSettle();
    final failed = server.requests.length;
    await tester.fling(list, const Offset(0, -200), 800);
    await tester.pumpAndSettle();
    expect(server.requests, hasLength(failed), reason: 'waits for a tap');
    server.isOff = false;
    await _tap(tester, 'Try again');
    for (var i = 0; i < 4; i++) {
      await tester.fling(list, const Offset(0, -3000), 8000);
      await tester.pumpAndSettle();
    }
    expect(find.text('Namma Metro 60'), findsOneWidget);
    final pages = [
      for (final request in server.requests)
        if (request.url.path == '/api/transactions') request.url.queryParameters['page'],
    ];
    expect(pages, containsAllInOrder(['1', '2', '2', '3']));
    expect(pages.where((page) => page == '3'), hasLength(1));
  });

  testWidgets('adds a transaction once, also when the answer got lost', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Save');
    expect(server.log.where((line) => line.startsWith('POST /api/transactions')), isEmpty);
    await tester.enterText(find.byKey(const Key('amount')), '1250.5');
    await tester.enterText(find.byKey(const Key('description')), 'Third Wave Coffee');
    await tester.pumpAndSettle();
    expect(find.text('1,250.5'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceTile, 'Category'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ListTile, 'Groceries'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'add');
    server.isOff = true;
    await _tap(tester, 'Save');
    final lost = server.lastBody;
    server.isOff = false;
    await _tap(tester, 'Save');
    final sent = server.requests.lastWhere((request) => request.method == 'POST');
    expect(sent.body, contains('"id":"${lost['id']}"'));
    expect(lost, containsPair('amount', 125050));
    expect(lost['date'], matches(RegExp(r'^\d{4}-\d\d-\d\d$')));
    expect(find.text('Third Wave Coffee'), findsOneWidget);
    expect(server.rows.where((row) => row['description'] == 'Third Wave Coffee'), hasLength(1));
  });

  testWidgets('never changes an amount while it is typed', (tester) async {
    await _home(tester, FakeServer());
    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    final field = find.descendant(of: find.byKey(const Key('amount')), matching: find.byType(EditableText));
    String shown() => tester.widget<EditableText>(field).controller.text;
    tester.testTextInput.log.clear();
    for (final text in ['1', '12', '125', '1250', '12500', '125000', '125000,', '125000,5']) {
      tester.testTextInput.enterText(text);
      await tester.pump();
      expect(shown(), text);
    }
    // Sending text back to the keyboard is what makes it lose a key that comes at the same moment.
    expect(tester.testTextInput.log.where((call) => call.method == 'TextInput.setEditingState'), isEmpty);
    await tester.tap(find.byKey(const Key('description')));
    await tester.pumpAndSettle();
    expect(shown(), '1,25,000.5');
    await tester.tap(find.byKey(const Key('amount')));
    await tester.pumpAndSettle();
    expect(shown(), '125000.5');
  });

  testWidgets('changes a transaction, and says why the server refuses', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    await tester.tap(find.text('Blinkit').hitTestable());
    await tester.pumpAndSettle();
    await _shoot(tester, 'details');
    await _tap(tester, 'Edit');
    await _shoot(tester, 'edit');
    await tester.enterText(find.byKey(const Key('description')), 'Locked');
    await _tap(tester, 'Save changes');
    expect(find.text('This day was checked against the bank.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('description')), 'Zepto');
    await _tap(tester, 'Save changes');
    expect(server.requests.lastWhere((request) => request.method == 'PUT').body, isNot(contains('tags')));
    expect(find.text('Zepto').hitTestable(), findsOneWidget);
  });

  testWidgets('deletes only after asking', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    await tester.tap(find.text('Blinkit').hitTestable());
    await tester.pumpAndSettle();
    await _tap(tester, 'Delete');
    await _shoot(tester, 'delete');
    await _tap(tester, 'Cancel');
    expect(server.log, isNot(contains('DELETE /api/transactions/t1')));
    await _tap(tester, 'Delete');
    await _tap(tester, 'Delete');
    expect(server.log, contains('DELETE /api/transactions/t1'));
    expect(find.text('Blinkit'), findsNothing);
  });

  testWidgets('goes back to the login when the session is over, and signs out', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    server.isSessionOver = true;
    await _tap(tester, 'Transactions');
    await tester.fling(find.byType(CustomScrollView).hitTestable(), const Offset(0, 400), 2000);
    await tester.pumpAndSettle();
    expect(find.byType(HomePage), findsNothing);
    server.isSessionOver = false;
    await _signIn(tester);
    await _tap(tester, 'Menu');
    await _shoot(tester, 'menu');
    await _tap(tester, 'Log out');
    expect(find.byType(HomePage), findsNothing);
    expect(await const FlutterSecureStorage().read(key: 'server'), isNot(contains('ft.session')));
  });

  testWidgets('hides every amount when asked to', (tester) async {
    await _home(tester, FakeServer());
    await tester.tap(find.byTooltip('Hide amounts'));
    await tester.pumpAndSettle();
    for (final tab in ['Home', 'Transactions', 'Accounts']) {
      await _tap(tester, tab);
      expect(find.textContaining(RegExp(r'[₹$]\d')), findsNothing, reason: tab);
    }
  });

  for (final language in ['hi', 'de', 'es', 'fr']) {
    testWidgets('fits a small phone with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = 1.5;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      await _home(tester, FakeServer(), size: const Size(320, 568));
      await _shoot(tester, 'today-$language');
      await tester.tap(find.byIcon(LucideIcons.plus));
      await tester.pumpAndSettle();
      await _shoot(tester, 'add-$language');
    });
  }
}

Future<void> _open(WidgetTester tester, FakeServer server, {Size size = const Size(390, 844)}) async {
  tester.view
    ..physicalSize = size * 2
    ..devicePixelRatio = 2;
  addTearDown(tester.view.reset);
  final look = Look(theme: Platform.environment['THEME'] == 'dark' ? ThemeMode.dark : ThemeMode.light);
  await tester.pumpWidget(
    RepaintBoundary(
      key: _picture,
      child: richeButler(look: look, overrides: [httpProvider.overrideWithValue(server.client)]),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, String text) async {
  await tester.tap(find.text(text).hitTestable().last);
  await tester.pumpAndSettle();
}

Future<void> _connect(WidgetTester tester, FakeServer server) async {
  await _open(tester, server);
  await tester.enterText(find.byType(TextField), server.origin);
  await _tap(tester, 'Continue');
}

Future<void> _signIn(WidgetTester tester, {String password = 'right-password'}) async {
  await tester.enterText(find.byType(TextField).first, 'asha@example.test');
  await tester.enterText(find.byType(TextField).last, password);
  await tester.testTextInput.receiveAction(TextInputAction.go);
  await tester.pumpAndSettle();
}

/// Opens the app as someone who is signed in already.
Future<void> _home(WidgetTester tester, FakeServer server, {Size size = const Size(390, 844)}) {
  FlutterSecureStorage.setMockInitialValues({
    'server': '{"address":"${server.origin}","cookies":{"ft.session":"whole%3D"}}',
  });
  return _open(tester, server, size: size);
}

Future<void> _shoot(WidgetTester tester, String name) async {
  if (_pictures == null) return;
  await tester.runAsync(() async {
    final boundary = _picture.currentContext!.findRenderObject()! as RenderRepaintBoundary;
    final image = await boundary.toImage(pixelRatio: 1);
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    File('$_pictures/$name.png')
      ..createSync(recursive: true)
      ..writeAsBytesSync(data!.buffer.asUint8List());
  });
}
