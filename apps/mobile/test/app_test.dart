import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/app.dart';
import 'package:richebutler/pages/about_page.dart';
import 'package:richebutler/pages/api_keys_page.dart';
import 'package:richebutler/pages/assistants_page.dart';
import 'package:richebutler/pages/bank_check_page.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/broker_login_page.dart';
import 'package:richebutler/pages/brokers_page.dart';
import 'package:richebutler/pages/categories_page.dart';
import 'package:richebutler/pages/category_form.dart';
import 'package:richebutler/pages/dashboard_forms.dart';
import 'package:richebutler/pages/dashboards_page.dart';
import 'package:richebutler/pages/data_page.dart';
import 'package:richebutler/pages/gmail_page.dart';
import 'package:richebutler/pages/handover_forms.dart';
import 'package:richebutler/pages/handover_page.dart';
import 'package:richebutler/pages/handover_reader.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/home_page.dart';
import 'package:richebutler/pages/import_page.dart';
import 'package:richebutler/pages/investment_files_page.dart';
import 'package:richebutler/pages/login_forms.dart';
import 'package:richebutler/pages/login_page.dart';
import 'package:richebutler/pages/menu_sheet.dart';
import 'package:richebutler/pages/messages_page.dart';
import 'package:richebutler/pages/notification_settings_page.dart';
import 'package:richebutler/pages/notifications_page.dart';
import 'package:richebutler/pages/people_forms.dart';
import 'package:richebutler/pages/people_page.dart';
import 'package:richebutler/pages/profile_page.dart';
import 'package:richebutler/pages/reports_page.dart';
import 'package:richebutler/pages/review_page.dart';
import 'package:richebutler/pages/rules_page.dart';
import 'package:richebutler/pages/settings_page.dart';
import 'package:richebutler/pages/settle_form.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_friend_page.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/pages/split_people_page.dart';
import 'package:richebutler/pages/splitting_page.dart';
import 'package:richebutler/pages/statements_page.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/link_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/services/file_reader.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/services/storage_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/card_face.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/folding_groups.dart';
import 'package:richebutler/widgets/history_list.dart';
import 'package:richebutler/widgets/line_chart.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/person_row.dart';
import 'package:richebutler/widgets/share_editor.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show CategoryKind, CardGroup, CardLook, CardSplit, DashboardPeriod, Space, SpaceKind, SpaceRole;
import 'package:shared_preferences/shared_preferences.dart';

import 'fake_outside.dart';
import 'fake_person.dart';
import 'fake_server.dart';
import 'fake_sorting.dart';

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

  test('forgets a login that was left by an app someone deleted', () async {
    const storage = FlutterSecureStorage();
    SharedPreferences.setMockInitialValues({});
    FlutterSecureStorage.setMockInitialValues({'server': 'left over'});
    await StorageService().clearAfterInstall();
    expect(await storage.readAll(), isEmpty);
    // From then on it stays.
    await storage.write(key: 'server', value: 'mine');
    await StorageService().clearAfterInstall();
    expect(await storage.read(key: 'server'), 'mine');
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

  testWidgets('has someone with a password from an admin choose their own', (tester) async {
    final server = FakeServer(mustChangePassword: true);
    await _connect(tester, server);
    await _signIn(tester);
    expect(find.byType(HomePage), findsNothing);
    await _shoot(tester, 'own-password');
    await tester.enterText(find.byType(TextField).first, 'wrong');
    await tester.enterText(find.byType(TextField).last, 'short');
    await _press(tester, 'Change password');
    expect(find.textContaining('at least 10 characters'), findsOneWidget);
    await tester.enterText(find.byType(TextField).last, 'my-own-password');
    await _press(tester, 'Change password');
    expect(find.text('That password is not right.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, 'right-password');
    await _press(tester, 'Change password');
    expect(find.byType(HomePage), findsOneWidget);
  });

  testWidgets('says so when the server is too old', (tester) async {
    final server = FakeServer()..version = '0.3.8';
    await _connect(tester, server);
    await _signIn(tester);
    expect(find.byType(HomePage), findsNothing);
    expect(find.textContaining('needs $oldestServer or newer'), findsOneWidget);
    // Opened again later, before and after the update.
    await tester.pumpWidget(const SizedBox());
    await _home(tester, server);
    expect(find.text('Update your server'), findsOneWidget);
    await _shoot(tester, 'server-too-old');
    server.version = oldestServer;
    await _tap(tester, 'Try again');
    expect(find.byType(HomePage), findsOneWidget);
  });

  testWidgets('shows what the server says on every page', (tester) async {
    await _home(tester, FakeServer());
    expect(find.text('₹84,619.50'), findsOneWidget);
    expect(find.text('RicheButler'), findsOneWidget);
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
    await tester.tap(find.byType(OwnAvatar));
    await tester.pumpAndSettle();
    await _shoot(tester, 'menu');
    // All of it is in sight, without scrolling.
    expect(find.text('App $appVersion, server 0.3.12').hitTestable(), findsOneWidget);
    await _tap(tester, 'Log out');
    expect(find.byType(HomePage), findsNothing);
    expect(await const FlutterSecureStorage().read(key: 'server'), isNot(contains('ft.session')));
  });

  testWidgets('searches and filters, with both always in sight', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    final field = find.byType(TextField).hitTestable();
    final list = find.byType(CustomScrollView).hitTestable();
    await tester.fling(list, const Offset(0, -900), 3000);
    await tester.pumpAndSettle();
    expect(field, findsOneWidget);
    expect(find.text('This month').hitTestable(), findsOneWidget);
    final place = tester.getTopLeft(field);
    tester.view.viewInsets = const FakeViewPadding(bottom: 672);
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(field), place, reason: 'nothing jumps when the keyboard opens');
    tester.view.resetViewInsets();
    await tester.pumpAndSettle();
    await _shoot(tester, 'transactions-scrolled');

    final before = server.requests.length;
    for (final text in ['b', 'bl', 'bli']) {
      await tester.enterText(field, text);
      await tester.pump(const Duration(milliseconds: 100));
    }
    await tester.pumpAndSettle(const Duration(milliseconds: 400));
    expect(server.requests, hasLength(before + 1), reason: 'one request, not one for each letter');
    expect(server.requests.last.url.queryParameters, containsPair('search', 'bli'));
    expect(server.requests.last.url.queryParameters, containsPair('page', '1'));
    expect(find.text('Blinkit').hitTestable(), findsOneWidget);
    expect(find.text('Salary'), findsNothing);

    await tester.enterText(field, 'nothing like it');
    await tester.pumpAndSettle(const Duration(milliseconds: 400));
    await _shoot(tester, 'transactions-none');
    await _tap(tester, 'Clear search and filter');
    expect(tester.widget<TextField>(field).controller!.text, isEmpty);
    expect(find.text('Blinkit').hitTestable(), findsOneWidget);

    await tester.tap(find.byTooltip('Filters'));
    await tester.pumpAndSettle();
    expect(find.text('Show 60 transactions'), findsOneWidget);
    await _shoot(tester, 'filters');
    await tester.tap(find.widgetWithText(FilterPill, 'Spent'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilterPill, '₹500 to ₹2,000'));
    await tester.pumpAndSettle();
    expect(find.text('Show 0 transactions'), findsOneWidget);
    // With the keyboard open, the sheet has little room.
    tester.view.viewInsets = const FakeViewPadding(bottom: 600);
    await tester.showKeyboard(find.byType(MoneyInput).at(0));
    await tester.enterText(find.byType(MoneyInput).at(0), '500');
    await tester.enterText(find.byType(MoneyInput).at(1), '30.05');
    await tester.pumpAndSettle(const Duration(milliseconds: 600));
    expect(find.text('Enter two amounts, the lower one first.'), findsNothing, reason: 'still typing');
    await tester.tap(find.textContaining('Show ').last);
    await tester.pumpAndSettle();
    expect(find.text('Enter two amounts, the lower one first.').hitTestable(), findsOneWidget);
    await tester.enterText(find.byType(MoneyInput).at(0), '30');
    // Counts without leaving the field first.
    await tester.tap(find.textContaining('Show ').last);
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsNothing);
    tester.view.resetViewInsets();
    await tester.pumpAndSettle();
    final asked = server.requests.last.url.queryParameters;
    expect([asked['type'], asked['min'], asked['max']], ['expense', '3000', '3005']);
    await tester.tap(find.byTooltip('Filters'));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(MoneyInput, '30.05'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.widgetWithText(FilterPill, 'Travel'),
      200,
      scrollable: find.descendant(of: find.byType(BottomSheet), matching: find.byType(Scrollable)).first,
    );
    await tester.tap(find.widgetWithText(FilterPill, 'Travel'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Show 2 transactions');
    expect(find.text('Namma Metro 4').hitTestable(), findsOneWidget);
    expect(tester.testTextInput.isVisible, isFalse, reason: 'the keyboard stays away');
    await _shoot(tester, 'transactions-filtered');

    // A cross takes one away, and the last button all of them.
    await tester.tap(find.widgetWithText(FilterPill, 'Spent').hitTestable());
    await tester.pumpAndSettle();
    expect(server.requests.last.url.queryParameters, isNot(contains('type')));
    expect(server.requests.last.url.queryParametersAll, containsPair('category', ['Travel']));
    server.isOff = true;
    await tester.tap(find.widgetWithText(FilterPill, 'Travel').hitTestable());
    await tester.pumpAndSettle();
    expect(find.text('Namma Metro 4'), findsNothing, reason: 'rows of another search would be wrong');
    server.isOff = false;
    await _tap(tester, 'Try again');
    expect(find.text('Namma Metro 4').hitTestable(), findsOneWidget);
  });

  testWidgets('finds a category by its translated name', (tester) async {
    tester.platformDispatcher.localesTestValue = [const Locale('de')];
    addTearDown(tester.platformDispatcher.clearAllTestValues);
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Buchungen');
    await tester.enterText(find.byType(TextField).hitTestable(), 'gehalt');
    await tester.pumpAndSettle(const Duration(milliseconds: 400));
    expect(server.requests.last.url.queryParameters, containsPair('searchCategories', 'Salary'));
    expect(find.text('Salary').hitTestable(), findsOneWidget);
  });

  testWidgets('keeps room for the list on a phone held sideways with its keyboard open', (tester) async {
    await _home(tester, FakeServer(), size: const Size(844, 390));
    await _tap(tester, 'Transactions');
    await _shoot(tester, 'transactions-sideways');
    tester.view.viewInsets = const FakeViewPadding(bottom: 420);
    await tester.pumpAndSettle();
    expect(find.byType(TextField).hitTestable(), findsOneWidget);
    expect(find.text('Blinkit').hitTestable(), findsOneWidget);
  });

  testWidgets('has a bar from edge to edge behind Save, also beside a camera', (tester) async {
    await _home(tester, FakeServer(), size: const Size(844, 390));
    tester.view.padding = const FakeViewPadding(left: 118, right: 118);
    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    final button = find.widgetWithText(FilledButton, 'Save');
    final bar = find.ancestor(
      of: button,
      matching: find.byWidgetPredicate((widget) => widget is SafeArea && !widget.top && widget.bottom),
    );
    expect(tester.getSize(bar.first).width, 844);
    expect(tester.getTopLeft(button).dx, greaterThanOrEqualTo(59));
    await _shoot(tester, 'add-sideways');
  });

  testWidgets('shows the picture of the person in the bar', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    expect(find.text('AR'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    server.picture = File('assets/icon.png').readAsBytesSync();
    await _home(tester, server);
    expect(find.text('AR'), findsNothing);
    expect(find.descendant(of: find.byType(OwnAvatar), matching: find.byType(Image)), findsOneWidget);
  });

  testWidgets('says so when asking again does not work, and keeps the old amounts', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    for (final (tab, kept) in [('Home', '₹84,619.50'), ('Accounts', '−₹8,450'), ('Transactions', 'Blinkit')]) {
      await _tap(tester, tab);
      final list = find.byType(RefreshIndicator).hitTestable();
      server.isOff = true;
      await tester.fling(list, const Offset(0, 400), 1500);
      await tester.pumpAndSettle();
      expect(find.byIcon(LucideIcons.cloudOff).hitTestable(), findsOneWidget, reason: tab);
      expect(find.text(kept).hitTestable(), findsWidgets, reason: tab);
      await _shoot(tester, 'outdated-$tab');
      server.isOff = false;
      await tester.fling(list, const Offset(0, 400), 1500);
      await tester.pumpAndSettle();
      expect(find.byIcon(LucideIcons.cloudOff).hitTestable(), findsNothing, reason: tab);
    }
  });

  testWidgets('writes dates in the calendar with the day first', (tester) async {
    await _home(tester, FakeServer());
    await tester.tap(find.byIcon(LucideIcons.plus));
    await tester.pumpAndSettle();
    final page = tester.element(find.byType(MoneyInput).first);
    expect(MaterialLocalizations.of(page).formatMediumDate(DateTime(2026, 12, 27)), 'Sun, 27 Dec');
    expect(MaterialLocalizations.of(page).licensesPageTitle, 'Licences');
  });

  testWidgets('opens net worth from the menu and from the first page', (tester) async {
    await _home(tester, FakeServer());
    await _openSection(tester, 'Net worth');
    expect(find.text('₹16,25,000'), findsOneWidget);
    expect(find.text('HDFC Savings'), findsNothing);
    await _shoot(tester, 'net-worth');
    final line = find.byType(LineChart);
    final touch = await tester.startGesture(tester.getTopLeft(line) + const Offset(2, 80));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.textContaining('28 Aug 2026: ₹11,71,550'), findsOneWidget);
    await touch.up();
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Cash and bank'), 200, scrollable: find.byType(Scrollable).last);
    await _tap(tester, 'Cash and bank');
    await _shoot(tester, 'net-worth-open');
    await _tap(tester, 'HDFC Savings');
    expect(find.text('₹1,25,000.50'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.pageBack();
    await tester.pumpAndSettle();
    await _tap(tester, 'Net worth');
    expect(find.text('You own'), findsOneWidget);
  });

  testWidgets('sets, changes and removes budgets', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Budgets');
    expect(find.text('₹750'), findsOneWidget, reason: 'over');
    expect(find.text('₹9,250 of ₹8,500'), findsOneWidget);
    await _shoot(tester, 'budgets');

    await tester.tap(find.byTooltip('Add budget'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Set budget');
    expect(find.text('Enter an amount above zero, such as 10,000.'), findsOneWidget);
    await _tap(tester, 'Use this');
    expect(find.text('10,000'), findsOneWidget);
    await _shoot(tester, 'budget-form');
    await _tap(tester, 'Set budget');
    final sent = server.requests.lastWhere((request) => request.method == 'PUT').body;
    expect(sent, contains('"category":null'), reason: 'everything');
    expect(sent, contains('"amount":1000000'));

    await _tap(tester, 'Groceries');
    await _tap(tester, 'Remove budget');
    expect(server.log, contains('DELETE /api/budgets/b1'));
    expect(find.text('Groceries'), findsNothing);
  });

  testWidgets('adds, pays, skips and removes bills, each with a way back', (tester) async {
    final server = FakeServer()..accounts.removeWhere((account) => account['kind'] == 'investment');
    await _home(tester, server);
    await _openSection(tester, 'Bills and SIPs');
    for (final text in ['₹3,200', '2 days late', 'Due in 3 days', 'Late', 'In the next 7 days']) {
      expect(find.text(text), findsOneWidget, reason: text);
    }
    await _shoot(tester, 'bills');

    await tester.tap(find.byTooltip('Mark House rent as paid'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'pay');
    await _tap(tester, 'Mark as paid');
    final paid = server.sent('POST', '/api/bills/rent/pay');
    expect(paid, containsPair('dueDate', server.bills.first['nextDue']));
    expect(paid, containsPair('amount', 2800000));
    expect(paid, containsPair('accountId', FakeServer.bank));
    expect(paid, isNot(contains('transactionId')));
    await _shoot(tester, 'bills-paid');
    await _tap(tester, 'Undo');
    expect(server.sent('POST', '/api/bills/rent/undo'), {'dueDate': server.bills.first['nextDue']});

    await tester.tap(find.byTooltip('Mark House rent as paid'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Use this');
    expect(server.sent('POST', '/api/bills/rent/pay').keys, unorderedEquals(['dueDate', 'transactionId']));

    await _tap(tester, 'House rent');
    await _shoot(tester, 'bill');
    await _tap(tester, 'Remove');
    expect(find.text('House rent'), findsNothing);
    await _tap(tester, 'Undo');
    expect(find.text('House rent'), findsOneWidget);
    await _tap(tester, 'House rent');
    await _tap(tester, 'Skip next');
    expect(server.log, contains('POST /api/bills/rent/skip'));

    await tester.tap(find.byTooltip('Add bill, SIP or income'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Add');
    expect(find.textContaining('Enter an amount above zero'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('amount')), '649');
    await _tap(tester, 'Add');
    expect(find.text('Enter a name.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('name')), 'Netflix');
    await tester.pumpAndSettle();
    await _shoot(tester, 'bill-form');
    await _tap(tester, 'What is it?');
    await _tap(tester, 'SIP');
    expect(find.textContaining('It counts under Mutual funds.'), findsOneWidget);
    await _tap(tester, 'Add');
    final sip = server.sent('POST', '/api/bills');
    expect(sip, containsPair('toNewAccount', 'Mutual funds'));
    expect(sip, isNot(contains('toAccountId')));

    await tester.tap(find.byTooltip('Add bill, SIP or income'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('amount')), '649');
    await tester.enterText(find.byKey(const Key('name')), 'Netflix');
    await tester.pumpAndSettle();
    await _tap(tester, 'What is it?');
    await _tap(tester, 'Card payment');
    await _tap(tester, 'Add');
    final card = server.sent('POST', '/api/bills');
    expect(card, containsPair('toAccountId', FakeServer.card));
    expect(card, containsPair('responsibleId', 'u1'));
    expect(find.text('Netflix'), findsNWidgets(2));
  });

  testWidgets('pays what is due from the first page', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await tester.scrollUntilVisible(find.text('Broadband'), 200, scrollable: find.byType(Scrollable).first);
    await _tap(tester, 'Broadband');
    await _tap(tester, 'Mark as paid');
    expect(server.log, contains('POST /api/bills/broadband/pay'));
  });

  testWidgets('shows what is coming, and leads to what was spent on a day', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Calendar');
    expect(find.text('₹58,800'), findsOneWidget);
    expect(find.textContaining('HDFC Savings would be ₹500 short'), findsOneWidget);
    await _shoot(tester, 'calendar');
    await _tap(tester, 'Can I afford it?');
    await tester.enterText(find.byKey(const Key('amount')), '50000');
    await _tap(tester, 'Check');
    expect(find.textContaining('Not yet. It fits from'), findsOneWidget);
    expect(server.sent('POST', '/api/calendar/purchase'), containsPair('months', 1));
    await _shoot(tester, 'afford');
    await tester.tapAt(const Offset(20, 60));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();

    await _tap(tester, 'Count everyday spending too');
    expect(server.asked('/api/calendar'), containsPair('everyday', 'false'));
    final page = find.byType(Scrollable).last;
    await tester.scrollUntilVisible(find.text('₹450.50 spent'), 200, scrollable: page);
    await tester.pumpAndSettle();
    await _shoot(tester, 'calendar-days');
    await _tap(tester, '₹450.50 spent');
    await _shoot(tester, 'calendar-day');
    await _tap(tester, 'Paid');
    expect(find.text('Pay House rent'), findsOneWidget);
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(find.text('Week'), -200, scrollable: page);
    await tester.pumpAndSettle();
    await _tap(tester, 'Week');
    expect(server.asked('/api/calendar'), contains('week'));
    await tester.tap(find.byTooltip('Later'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Today'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('₹450.50 spent'), 200, scrollable: page);
    await tester.pumpAndSettle();
    await _tap(tester, '₹450.50 spent');
    await _tap(tester, 'See what was spent and received');
    final asked = server.asked('/api/transactions');
    expect(asked['from'], asked['to']);
    expect(find.byType(FilterPill).hitTestable(), findsWidgets);
  });

  testWidgets('saves for goals', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Goals');
    expect(find.text('41%'), findsOneWidget);
    expect(find.text('Reached'), findsOneWidget);
    await _shoot(tester, 'goals');
    await tester.tap(find.byTooltip('Add goal'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Car');
    await tester.enterText(find.byKey(const Key('amount')), '500000');
    await _tap(tester, 'In a year');
    await _shoot(tester, 'goal-form');
    await _tap(tester, 'Start saving');
    final sent = server.sent('POST', '/api/goals');
    expect(sent, containsPair('name', 'Car'));
    expect(sent, containsPair('target', 50000000));
    expect(sent, containsPair('accountIds', <Object>[]));
    expect(sent, contains('targetDate'));

    await _tap(tester, 'Ladakh trip');
    await _shoot(tester, 'goal');
    await _tap(tester, 'Put aside');
    await _tap(tester, 'Took out');
    await tester.enterText(find.byKey(const Key('amount')), '2000');
    await _tap(tester, 'Whose money?');
    await _tap(tester, 'Someone else');
    await _tap(tester, 'Save');
    expect(find.text('Enter whose money it is.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('person')), 'Grandma');
    await _shoot(tester, 'goal-entry');
    await _tap(tester, 'Save');
    final entry = server.sent('POST', '/api/goals/trip/entries');
    expect([entry['person'], entry['amount']], ['Grandma', -200000]);

    await tester.scrollUntilVisible(find.byTooltip('Remove'), 200, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.byTooltip('Remove'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.log, contains('DELETE /api/goals/trip/entries/e1'));
    await tester.fling(find.byType(Scrollable).last, const Offset(0, 600), 3000);
    await tester.pumpAndSettle();
    await _tap(tester, 'Mark as finished');
    expect(server.sent('PUT', '/api/goals/trip/finished'), {'finished': true});
    await _tap(tester, 'Open again');
    await _tap(tester, 'Change');
    await tester.scrollUntilVisible(find.text('Delete goal'), 200, scrollable: find.byType(Scrollable).last);
    await _tap(tester, 'Delete goal');
    await _tap(tester, 'Delete');
    expect(server.log, contains('DELETE /api/goals/trip'));
    expect(find.text('Goals'), findsOneWidget);
    expect(find.text('Ladakh trip'), findsNothing);
  });

  testWidgets('shows investments, and adds, updates and closes one', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Investments');
    expect(find.text('₹21,41,122.59'), findsOneWidget);
    await _shoot(tester, 'investments');
    await _scrollTo(tester, find.text('Fixed deposit').last);
    expect(find.text('SBI deposit'), findsNothing, reason: 'its category is closed');
    await _tap(tester, 'Fixed deposit');
    await _scrollTo(tester, find.text('SBI deposit'));
    await _shoot(tester, 'investments-list');
    await _tap(tester, 'Sold or closed (1)');
    expect(find.text('Old deposit'), findsOneWidget);
    await _tap(tester, 'Show less');
    expect(find.text('Home loan'), findsNothing);
    expect(find.text('Old deposit'), findsNothing);

    await _tap(tester, 'SBI deposit');
    expect(server.asked('/api/net-worth/history'), containsPair('account', 'deposit'));
    expect(find.text('+₹25,000 (+5.0%)'), findsOneWidget);
    await _shoot(tester, 'asset');
    await _tap(tester, 'Update value');
    await _tap(tester, 'Save value');
    expect(find.textContaining('Enter amounts as numbers'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('amount')), '530000');
    await _tap(tester, 'Save value');
    final value = server.sent('POST', '/api/assets/deposit/values');
    expect([value['value'], value['invested']], [53000000, 50000000]);

    await _tap(tester, 'Change');
    await _shoot(tester, 'asset-details');
    await tester.enterText(_field('rate'), '7.35');
    await _tap(tester, 'Save changes');
    final details = server.sent('PUT', '/api/assets/deposit');
    expect([details['kind'], details['rate'], details['maturityValue']], ['fd', 735, 54000000]);

    await _scrollTo(tester, find.byTooltip('Remove').first);
    await tester.tap(find.byTooltip('Remove').first);
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.log.any((line) => line.startsWith('DELETE /api/assets/deposit/values/')), isTrue);
    await _scrollTo(tester, find.text('What could it become?'));
    await _shoot(tester, 'asset-end');
    await _toTop(tester);
    await _tap(tester, 'Mark as closed');
    await _shoot(tester, 'asset-close');
    await _tap(tester, 'Close SBI deposit');
    expect(server.sent('POST', '/api/assets/deposit/close')['payout'], {
      'toAccountId': FakeServer.bank,
      'amount': 54000000,
    });
    await _tap(tester, 'Undo closing');
    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();

    await _toTop(tester);
    await tester.tap(find.byTooltip('Add investment'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'add-worth');
    await _scrollTo(tester, find.text('Gold'));
    await _tap(tester, 'Gold');
    await tester.enterText(find.byKey(const Key('amount')), '80000');
    await tester.tap(find.widgetWithText(FilledButton, 'Add gold'));
    await tester.pumpAndSettle();
    final added = server.sent('POST', '/api/assets');
    expect(added['target'], {'spaceId': FakeServer.space, 'name': 'Gold'});
    expect([added['kind'], added['value'], added['invested']], ['gold', 8000000, null]);
    // Back on the list, where it stands.
    expect(find.byTooltip('Add investment'), findsOneWidget);
    await _scrollTo(tester, find.text('₹80,000').first);
  });

  testWidgets('shows a stock with its tax, and takes trades and prices by hand', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Investments');
    await _scrollTo(tester, find.text('Update prices'));
    await _tap(tester, 'Update prices');
    await _tap(tester, 'Save prices');
    expect(find.text('Enter at least one price.'), findsOneWidget);
    await tester.enterText(find.byType(MoneyInput), '1,620.5');
    await _tap(tester, 'Save prices');
    expect(server.sent('PUT', '/api/investments/prices')['prices'], [
      {'holdingId': 'infy', 'price': 16205000},
    ]);

    await _scrollTo(tester, find.text('Stocks and ETFs').last);
    await _tap(tester, 'Stocks and ETFs');
    await _scrollTo(tester, find.text('INFY'));
    await _tap(tester, 'INFY');
    expect(server.asked('/api/net-worth/history'), containsPair('holding', 'infy'));
    await _shoot(tester, 'stock');
    await _scrollTo(tester, find.text('Add trade, split or dividend'));
    await _tap(tester, 'Add trade, split or dividend');
    await tester.enterText(_field('units'), '10');
    await _tap(tester, 'Add');
    expect(find.textContaining('above zero'), findsOneWidget);
    await tester.enterText(_field('price'), '1,500');
    await _shoot(tester, 'trade');
    await _tap(tester, 'Add');
    expect(server.sent('POST', '/api/investments/entries'), {
      'target': {'holdingId': 'infy'},
      'entry': {'type': 'buy', 'date': Day.today(), 'units': 100000, 'price': 15000000},
    });
    await _tap(tester, 'Add trade, split or dividend');
    await _tap(tester, 'Split');
    await tester.enterText(_field('to split'), '5');
    await _tap(tester, 'Add');
    final split = server.sent('POST', '/api/investments/entries')['entry'];
    expect(split, {'type': 'split', 'date': Day.today(), 'from': 1, 'to': 5});

    // Only what was added by hand can go.
    await _scrollTo(tester, find.byTooltip('Remove'));
    await tester.tap(find.byTooltip('Remove'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.log, contains('DELETE /api/investments/holdings/infy/entries/h2'));

    await _scrollTo(tester, _field('sell for'));
    await tester.enterText(_field('sell for'), '10000');
    await _pause(tester);
    expect(server.asked('/api/investments/holdings/infy/tax'), containsPair('amount', '1000000'));
    await _scrollTo(tester, find.textContaining('turn long term'));
    await _shoot(tester, 'stock-tax');
  });

  testWidgets('shows what a loan still costs, and what paying extra saves', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Loans');
    await _shoot(tester, 'loans');
    expect(find.text('₹24,00,000'), findsWidgets);
    await _tap(tester, 'Home loan');
    expect(find.text('13 years and 7 months'), findsOneWidget);
    await _shoot(tester, 'loan');
    await _tap(tester, 'Record prepayment');
    await tester.enterText(find.byKey(const Key('amount')), '9900000');
    await _tap(tester, 'Save');
    expect(find.text('That is more than you still owe.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('amount')), '40000');
    await _pause(tester);
    expect(find.textContaining('₹80,000'), findsOneWidget);
    await _shoot(tester, 'prepayment');
    await _tap(tester, 'Save');
    final paid = server.sent('POST', '/api/transactions');
    expect([paid['toAccountId'], paid['amount'], paid['loanPayment']], [FakeServer.loan, 4000000, 'prepayment']);

    await _scrollTo(tester, _field('once'));
    await tester.enterText(_field('once'), '100000');
    await tester.tap(find.widgetWithText(FilterPill, 'In 12 months'));
    await _pause(tester);
    final asked = server.sent('POST', '/api/loans/${FakeServer.loan}/prepayment');
    expect([asked['once'], asked['afterMonths'], asked['keep']], [10000000, 12, 'emi']);
    await _scrollTo(tester, find.textContaining('like earning'));
    await _shoot(tester, 'loan-extra');
    await _scrollTo(tester, find.text('Remind me'));
    await _tap(tester, 'Remind me');
    expect(find.text('EMI of Home loan'), findsOneWidget);
    await _tap(tester, 'Add');
    expect(server.sent('POST', '/api/bills'), containsPair('kind', 'emi'));
  });

  testWidgets('says that a transaction paid a loan', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Blinkit');
    await _tap(tester, 'It paid a loan');
    await _shoot(tester, 'paid-loan');
    await _tap(tester, 'EMI');
    expect(server.sent('PUT', '/api/transactions/t1/loan-payment'), {'loanId': FakeServer.loan, 'kind': 'emi'});
    expect(find.text('It paid a loan'), findsNothing);
  });

  testWidgets('adds accounts, also in another currency, and checks one against the bank', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    expect(find.text('In all accounts'), findsOneWidget);
    // Investments are one row until someone opens it.
    expect(find.text('Zerodha'), findsNothing);
    await _tap(tester, 'Others');
    expect(find.text('Zerodha'), findsOneWidget);
    await _toTop(tester);

    Future<void> add(String kind, String name, String amount) async {
      await _toTop(tester);
      await _tap(tester, 'Add account');
      await _tap(tester, kind);
      await tester.enterText(find.byKey(const Key('name')), name);
      await tester.enterText(find.byKey(const Key('amount')), amount);
      await tester.pumpAndSettle();
    }

    await add('Credit card', 'SBI card', '2500');
    await _shoot(tester, 'account-add');
    await tester.tap(find.widgetWithText(FilledButton, 'Add account'));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/accounts'), {
      'spaceId': FakeServer.space,
      'name': 'SBI card',
      'kind': 'card',
      'currency': 'INR',
      'openingBalance': -250000,
      'date': Day.today(),
    });
    expect(find.text('SBI card'), findsOneWidget);

    await add('Bank account', 'Yen', '1500');
    await tester.tap(find.text('Currency'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Japanese Yen (JPY)');
    await tester.tap(find.widgetWithText(FilledButton, 'Add account'));
    await tester.pumpAndSettle();
    expect(find.textContaining('how many rupees 1 Japanese Yen is'), findsOneWidget);
    final rate = find.descendant(of: find.byKey(const Key('rate')), matching: find.byType(TextField));
    await tester.ensureVisible(rate);
    await tester.enterText(rate, '0.5925');
    await tester.tap(find.widgetWithText(FilledButton, 'Add account'));
    await tester.pumpAndSettle();
    // Yen have no decimals.
    expect(
      server.sent('POST', '/api/accounts'),
      allOf(containsPair('openingBalance', 1500), containsPair('currency', 'JPY'), containsPair('rate', 592500)),
    );

    await _scrollTo(tester, find.text('HDFC Savings'));
    await _tap(tester, 'HDFC Savings');
    await _shoot(tester, 'account');
    await _tap(tester, 'Check against your bank');
    final lock = find.widgetWithText(FilledButton, 'Lock up to this day');
    await tester.enterText(find.byKey(const Key('amount')), '125100');
    await tester.pumpAndSettle();
    expect(find.textContaining('so ₹99.50 too little'), findsOneWidget);
    expect(tester.widget<FilledButton>(lock).onPressed, isNull);
    await _shoot(tester, 'account-check');
    await tester.enterText(find.byKey(const Key('amount')), '125000.50');
    await tester.pumpAndSettle();
    await tester.tap(lock);
    await tester.pumpAndSettle();
    expect(server.sent('PUT', '/api/accounts/${FakeServer.bank}/lock'), {
      'date': Day.today().plus(-1),
      'balance': 12500050,
    });

    await _tap(tester, 'Bank messages');
    final endings = find.descendant(of: find.byKey(const Key('endings')), matching: find.byType(TextField));
    await tester.enterText(endings, '12345');
    await _tap(tester, 'Save');
    expect(find.textContaining('only the last 3 or 4 digits'), findsOneWidget);
    await tester.enterText(endings, '1234, 567');
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/accounts/${FakeServer.bank}/endings'), {
      'endings': ['1234', '567'],
    });
    await tester.tap(find.byTooltip('Add to HDFC Savings'));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(ChoiceTile, 'HDFC Savings'), findsOneWidget);
  });

  testWidgets('shows saved cards only when asked, hides them again, and shares them', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('All cards'));
    await _shoot(tester, 'accounts-cards');
    await _tap(tester, 'All cards');
    await _scrollTo(tester, find.text('Ravi Rao shares this with you'));
    await _shoot(tester, 'cards');
    await _toTop(tester);
    await _scrollTo(tester, find.text('Travel card'));
    await _tap(tester, 'Travel card');
    expect(find.textContaining('4111'), findsNothing);
    String? copied;
    await _tap(tester, 'Show all details');
    expect(find.text('4111\u00a01111\u00a01111\u00a01111'), findsOneWidget);
    await _shoot(tester, 'card');
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method == 'Clipboard.setData') copied = (call.arguments as Map)['text'] as String;
      return null;
    });
    await tester.tap(find.byTooltip('Copy Card number'));
    await tester.pumpAndSettle();
    expect(copied, '4111111111111111');
    expect(find.text('Card number copied'), findsOneWidget);
    // Hidden after a while, and as soon as the app is left.
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tester.pumpAndSettle();
    expect(find.textContaining('4111'), findsNothing);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);

    await _tap(tester, 'Only you can see this');
    await _tap(tester, 'For a week');
    await _tap(tester, 'Ravi Rao');
    await _shoot(tester, 'card-share');
    await _tap(tester, 'Save');
    final [share] = server.sent('PUT', '/api/vault/v1/shares')['shares']! as List;
    final until = DateTime.parse((share as Map)['expiresAt'] as String);
    expect(until.difference(DateTime.now()).inHours, inInclusiveRange(166, 168));
    expect(find.text('Shared with Ravi Rao'), findsOneWidget);
    await _tap(tester, 'Who looked');
    expect(find.text('Ravi Rao looked at it'), findsOneWidget);
    expect(find.text('You shared it with Ravi Rao'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _tap(tester, 'Change');
    expect(find.text('In the blue wallet'), findsOneWidget);
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/vault/v1'), {
      'kind': 'card',
      'label': 'Travel card',
      'accountId': null,
      'cardType': 'prepaid',
      'fields': {'number': '4111111111111111', 'expiry': '08/29', 'note': 'In the blue wallet'},
    });
    await _scrollTo(tester, find.widgetWithText(OutlinedButton, 'Delete'));
    await _tap(tester, 'Delete');
    await tester.tap(find.widgetWithText(TextButton, 'Delete'));
    await tester.pumpAndSettle();
    expect(find.text('Travel card'), findsNothing);
  });

  testWidgets('shows what a card gives back, and takes what came', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    expect(find.text('+30 points (1.6%)'), findsOneWidget);
    await _shoot(tester, 'rewards-list');
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('All cards'));
    await _tap(tester, 'All cards');
    await _pause(tester);
    expect(find.textContaining('340 points left until the limit'), findsOneWidget);
    await tester.enterText(find.byType(TextField).hitTestable().first, 'Swiggy');
    await _pause(tester);
    final asked = server.requests.lastWhere((request) => request.url.path == '/api/rewards/best').url.queryParameters;
    expect(asked, allOf(containsPair('text', 'Swiggy'), containsPair('amount', '100000')));
    await _shoot(tester, 'rewards-best');
    await _tap(tester, 'ICICI Credit Card  Best');
    expect(find.text('₹8,450 not paid yet'), findsOneWidget);
    await _shoot(tester, 'rewards-account');
    await _tap(tester, 'Rewards');
    expect(find.text('1,322 points'), findsOneWidget);
    expect(find.text('10 points for every ₹150, at most 1,000 points'), findsOneWidget);
    await _shoot(tester, 'rewards');
    await _scrollTo(tester, find.text('Enter what came'));
    expect(find.textContaining(': 1,540 points expected'), findsOneWidget);
    await _tap(tester, 'Enter what came');
    await tester.enterText(_field('reward'), '1500');
    await _shoot(tester, 'rewards-received');
    await _tap(tester, 'Save');
    expect(
      server.sent('POST', '/api/rewards/${FakeServer.card}/entries'),
      allOf(containsPair('amount', 1500), containsPair('kind', 'received'), containsPair('cycle', isNotNull)),
    );
    expect(find.text('The bank gave 1,500 points, 40 points less'), findsWidgets);
    await _scrollTo(tester, find.text('What you entered'));
    await _scrollTo(tester, find.byTooltip('Remove').last);
    await _shoot(tester, 'rewards-past');
    await tester.tap(find.byTooltip('Remove').hitTestable().last);
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.requests.where((request) => request.method == 'DELETE').single.url.path, '/api/rewards/entries/r1');
    await _toTop(tester);
    await _scrollTo(tester, find.text('I used some'));
    await _tap(tester, 'I used some');
    await _tap(tester, 'Save');
    expect(find.text('Enter how many points you used.'), findsOneWidget);
    await tester.enterText(_field('reward'), '2,000');
    await _tap(tester, 'Save');
    expect(
      server.sent('POST', '/api/rewards/${FakeServer.card}/entries'),
      allOf(containsPair('amount', 2000), containsPair('kind', 'used')),
    );
  });

  testWidgets('takes the rates of a card, in percent or points', (tester) async {
    final server = FakeServer()..rewardPlan = null;
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('ICICI Credit Card'));
    await _tap(tester, 'ICICI Credit Card');
    await _tap(tester, 'Rewards');
    await _shoot(tester, 'rewards-start');
    await _tap(tester, 'Add rates');
    expect(find.text('A payment of ₹1,000 gives ₹10 back.'), findsOneWidget);
    await _scrollTo(tester, find.text('Add special rate'));
    await _tap(tester, 'Add special rate');
    await _tap(tester, 'Save rates');
    expect(find.text('Enter the rate for each special rate.'), findsOneWidget);
    await _scrollTo(tester, find.text('Groceries'));
    await _tap(tester, 'Groceries');
    final rate = find.widgetWithText(NumberField, '% back').hitTestable().last;
    await tester.enterText(find.descendant(of: rate, matching: find.byType(EditableText)), '5');
    await _shoot(tester, 'rewards-form');
    await _tap(tester, 'Save rates');
    expect(server.sent('PUT', '/api/rewards/${FakeServer.card}'), {
      'kind': 'cashback',
      'earn': 100,
      'per': 10000,
      'cap': null,
      'statementDay': 15,
      'pointValue': null,
      'validMonths': null,
      'rules': [
        {
          'earn': 500,
          'per': 10000,
          'label': 'Groceries',
          'categories': ['Groceries'],
          'texts': <String>[],
          'cap': null,
          'baseAfterCap': false,
        },
      ],
    });
    await tester.tap(find.byTooltip('Change rates'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Points');
    await _tap(tester, 'Save rates');
    expect(find.text('Enter what one point is worth, such as 0.25.'), findsOneWidget);
    await _scrollTo(tester, find.text('Remove rates'));
    await _tap(tester, 'Remove rates');
    await tester.tap(find.widgetWithText(TextButton, 'Remove rates').hitTestable().last);
    await tester.pumpAndSettle();
    expect(find.text('Add rates'), findsOneWidget);
  });

  testWidgets('changes saved rates without losing anything', (tester) async {
    final server = FakeServer();
    final before = server.rewardPlan;
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('ICICI Credit Card'));
    await _tap(tester, 'ICICI Credit Card');
    await _tap(tester, 'Rewards');
    await tester.tap(find.byTooltip('Change rates'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Save rates');
    expect(server.sent('PUT', '/api/rewards/${FakeServer.card}'), before);
  });

  testWidgets('shows the goals of a card, and sets up its bill and fee', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('ICICI Credit Card'));
    await _tap(tester, 'ICICI Credit Card');
    await _tap(tester, 'Set due date');
    expect(find.text('ICICI Credit Card bill'), findsOneWidget);
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();
    await _tap(tester, 'Spending, fee and goals');
    expect(find.text('2 domestic visits'), findsOneWidget);
    expect(find.textContaining('₹38,000 more until'), findsOneWidget);
    await _shoot(tester, 'card-goals');
    await _scrollTo(tester, find.text('The card pays for itself'));
    await _toTop(tester);
    await tester.tap(find.byTooltip('Set up'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Bill is made on');
    await _tap(tester, 'Last day of the month');
    await tester.enterText(_field('fee'), '999');
    await _shoot(tester, 'card-terms');
    await _scrollTo(tester, find.text('Something else'));
    await _tap(tester, 'Something else');
    await _tap(tester, 'Save');
    expect(find.text('Enter how much to spend for Something else.'), findsOneWidget);
    await _scrollTo(tester, find.byTooltip('Remove Something else'));
    await tester.tap(find.byTooltip('Remove Something else'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Save');
    final sent = server.sent('PUT', '/api/rewards/${FakeServer.card}/terms');
    expect(sent, allOf(containsPair('statementDay', null), containsPair('annualFee', 99900)));
    expect(sent['goals'], hasLength(2));
  });

  testWidgets('keeps the bank details of an account', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _tap(tester, 'Accounts');
    await _scrollTo(tester, find.text('ICICI Credit Card'));
    await _tap(tester, 'ICICI Credit Card');
    await _tap(tester, 'Bank details');
    Future<void> type(String key, String text) =>
        tester.enterText(find.descendant(of: find.byKey(Key(key)), matching: find.byType(TextField)), text);
    await type('accountNumber', '50100987654321');
    await type('ifsc', 'icic0001234');
    await _shoot(tester, 'bank-details-add');
    await _tap(tester, 'Save');
    expect(server.sent('POST', '/api/vault'), {
      'kind': 'account',
      'label': 'ICICI Credit Card',
      'accountId': FakeServer.card,
      'fields': {'accountNumber': '50100987654321', 'ifsc': 'icic0001234'},
    });
    await _tap(tester, 'Bank details');
    expect(find.text('•••• 4321'), findsOneWidget);
  });

  testWidgets('splits an expense with a group, and settles up', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Splitting');
    await _shoot(tester, 'splitting');
    expect(find.text('Overall, you are owed'), findsOneWidget);
    expect(find.text('₹1,200'), findsNWidgets(2));
    await _scrollTo(tester, find.text('Flat'));
    await _tap(tester, 'Goa trip');
    await _shoot(tester, 'split-group');
    expect(find.text('Ravi Rao owes you ₹1,300'), findsOneWidget);

    await _tap(tester, 'Add expense');
    await tester.enterText(find.byKey(const Key('amount')), '1000');
    await tester.enterText(_field('description'), 'Ferry');
    await tester.pumpAndSettle();
    await _shoot(tester, 'split-form');
    await _scrollTo(tester, find.text('By shares'));
    await _tap(tester, 'By shares');
    final parts = find.descendant(of: find.byType(ShareEditor), matching: find.byType(MoneyInput));
    await _scrollTo(tester, parts.last);
    await tester.enterText(parts.last, '2');
    await tester.pumpAndSettle();
    await _shoot(tester, 'split-shares');
    expect(find.text('Pays ₹500'), findsOneWidget);
    await _tap(tester, 'Save and split');
    expect(find.text('Choose a category.'), findsOneWidget);
    await _scrollTo(tester, find.text('Choose a category'));
    await _tap(tester, 'Choose a category');
    await _tap(tester, 'Travel');
    await _tap(tester, 'Save and split');
    final sent = server.sent('POST', '/api/splitting/groups/${FakeServer.trip}/entries');
    expect(sent, containsPair('amount', 100000));
    expect(sent, containsPair('paidById', 'p1'));
    expect(sent, containsPair('accountId', FakeServer.bank));
    expect(sent['split'], {
      'type': 'parts',
      'parts': [
        {'personId': 'p1', 'value': 1},
        {'personId': 'p2', 'value': 1},
        {'personId': 'p3', 'value': 2},
      ],
    });

    await tester.tap(find.bySemanticsLabel('Note payment from Ravi Rao to You'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'settle-up');
    await _tap(tester, 'Note payment');
    expect(
      server.sent('POST', '/api/splitting/groups/${FakeServer.trip}/entries'),
      allOf(containsPair('fromId', 'p2'), containsPair('toId', 'p1'), containsPair('amount', 130000)),
    );
  });

  testWidgets('says which account a shared expense was, changes it, and brings back a deleted one', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Splitting');
    await _scrollTo(tester, find.text('Flat'));
    await _tap(tester, 'Goa trip');
    await _scrollTo(tester, find.text('Choose account'));
    expect(find.textContaining('You paid for Dinner at the beach, and 1 more.'), findsOneWidget);
    await _tap(tester, 'Choose account');
    await _shoot(tester, 'shared-entry');
    await _tap(tester, 'This one');
    expect(server.sent('PUT', '/api/splitting/entries/s1/money'), {'transactionId': 't9'});

    final dinner = find.text('Dinner at the beach');
    await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -150));
    await tester.pumpAndSettle();
    await _shoot(tester, 'split-entries');
    expect(dinner.hitTestable(), findsOneWidget);
    await _tap(tester, 'Dinner at the beach');
    await _tap(tester, 'Leave out');
    expect(server.sent('PUT', '/api/splitting/entries/s1/money'), isEmpty);
    await _tap(tester, 'Dinner at the beach');
    await _tap(tester, 'Change');
    await tester.enterText(find.byKey(const Key('amount')), '3000');
    await tester.pumpAndSettle();
    await _tap(tester, 'Save changes');
    expect(server.sent('PUT', '/api/splitting/entries/s1')['split'], {
      'type': 'equal',
      'personIds': ['p1', 'p2', 'p3'],
    });
    await _tap(tester, 'Dinner at the beach');
    await _tap(tester, 'Delete');
    expect(dinner, findsNothing);
    await _tap(tester, 'Undo');
    expect(server.log, contains('POST /api/splitting/entries/s1/restore'));
    await _scrollTo(tester, find.text('Load more'));
    await _tap(tester, 'Load more');
    expect(find.text('Load more'), findsNothing);
    await _scrollTo(tester, find.text('Coffee 30'));
  });

  testWidgets('makes a group, and adds, invites and removes people', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Splitting');
    await _tap(tester, 'New group');
    await tester.enterText(_field('name'), 'Goa trip');
    await _tap(tester, 'Ravi Rao');
    await tester.enterText(find.byKey(const Key('friend')), 'Meera');
    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'group-form');
    await _tap(tester, 'Create group');
    expect(server.sent('POST', '/api/splitting/groups'), {
      'name': 'Goa trip',
      'people': ['Meera'],
      'contactIds': ['u2'],
    });

    await tester.tap(find.byTooltip('People in Goa trip'));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Invite Priya'));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/invites'), {
      'target': {'spaceId': FakeServer.trip, 'role': 'editor', 'personId': 'p3'},
    });
    expect(find.textContaining('/join/made-up-code'), findsOneWidget);
    await _shoot(tester, 'split-people');
    await _scrollTo(tester, _field('name'));
    await tester.enterText(_field('name'), 'Kabir');
    await _tap(tester, 'Add');
    expect(server.sent('POST', '/api/splitting/groups/${FakeServer.trip}/people'), {'name': 'Kabir'});
    await _toTop(tester);
    await tester.tap(find.bySemanticsLabel('Remove Ravi Rao'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.log, contains('DELETE /api/spaces/${FakeServer.trip}/members/u2'));
    await _scrollTo(tester, find.text('Delete group'));
    await _tap(tester, 'Delete group');
    await _tap(tester, 'Delete group');
    expect(server.log, contains('DELETE /api/splitting/groups/${FakeServer.trip}'));
    expect(find.text('New group'), findsOneWidget);
  });

  testWidgets('shows what is open with a friend, and splits with them', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Splitting');
    await _scrollTo(tester, find.text('Friends'));
    await _tap(tester, 'Friends');
    await _scrollTo(tester, find.text('Goa trip, Flat'));
    await _tap(tester, 'Goa trip, Flat');
    await _shoot(tester, 'split-friend');
    await tester.tap(find.bySemanticsLabel('Settle up in Goa trip'));
    await tester.pumpAndSettle();
    expect(find.text('1,300'), findsOneWidget);
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();
    await _tap(tester, 'Split an expense');
    await tester.enterText(find.byKey(const Key('amount')), '900');
    await tester.pumpAndSettle();
    await _tap(tester, 'Paid by');
    await _tap(tester, 'Ravi Rao');
    await _scrollTo(tester, find.text('Choose a category'));
    await _tap(tester, 'Choose a category');
    await _tap(tester, 'Travel');
    await _tap(tester, 'Save and split');
    expect(server.sent('POST', '/api/splitting/with')['contactIds'], ['u2']);
    expect(
      server.sent('POST', '/api/splitting/groups/${FakeServer.trip}/entries'),
      allOf(containsPair('paidById', 'p2'), containsPair('accountId', null)),
    );
  });

  testWidgets('splits a transaction that is there, or makes it one of the family', (tester) async {
    final server = FakeServer()..hasFamily = true;
    await _home(tester, server);
    await _tap(tester, 'Blinkit');
    await _shoot(tester, 'split-this');
    await _tap(tester, 'It was for Rao family');
    expect(server.sent('PUT', '/api/transactions/t1/family'), {'familyId': FakeServer.family});
    await _tap(tester, 'Blinkit');
    await _tap(tester, 'Split this');
    await _tap(tester, 'Choose a group or friends');
    await _shoot(tester, 'split-with');
    await _tap(tester, 'Goa trip');
    await _tap(tester, 'Save and split');
    expect(
      server.sent('POST', '/api/splitting/groups/${FakeServer.trip}/entries'),
      allOf(containsPair('transactionId', 't1'), containsPair('amount', 45050)),
    );
    // With what was typed so far.
    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('amount')), '120');
    await tester.pumpAndSettle();
    await _tap(tester, 'Split this expense');
    expect(find.text('120'), findsOneWidget);
  });

  testWidgets('answers invitations and people who want to connect', (tester) async {
    final server = FakeServer()..waiting();
    await _home(tester, server);
    await _shoot(tester, 'today-waiting');
    expect(find.text('Kabir Shah invited you to Goa trip'), findsOneWidget);
    final family = find.ancestor(of: find.text('Meera Rao invited you to Rao family'), matching: find.byType(Panel));
    await tester.tap(find.descendant(of: family, matching: find.text('Join')));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/invitations/i1'), {'accept': true});
    expect(find.text('Meera Rao invited you to Rao family'), findsNothing);
    await _tap(tester, 'Not now');
    expect(server.sent('POST', '/api/invitations/i2'), {'accept': false});

    await _openSection(tester, 'People');
    await _shoot(tester, 'people');
    await _scrollTo(tester, find.text('Rao family'));
    await _toTop(tester);
    expect(find.text('You asked, no answer yet'), findsOneWidget);
    await tester.tap(find.descendant(of: find.widgetWithText(PersonRow, 'Kabir Shah'), matching: find.text('Connect')));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/connections/c1'), {'accept': true});
    await _tap(tester, 'Take back');
    expect(server.log, contains('DELETE /api/connections/c2'));
    expect(find.text('Requests'), findsNothing);
    await _scrollTo(tester, find.bySemanticsLabel('Disconnect from Ravi Rao'));
    await _shoot(tester, 'people-end');
    await _tap(tester, 'Disconnect');
    await _tap(tester, 'Disconnect');
    expect(server.log, contains('DELETE /api/contacts/u2'));
  });

  testWidgets('connects, joins with a link, and makes a family space', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'People');
    expect(find.text('No family space yet'), findsOneWidget);
    await _tap(tester, 'Connect');
    await tester.enterText(_field('email'), 'nobody');
    await _tap(tester, 'Ask to connect');
    expect(find.text('Enter an email address.'), findsOneWidget);
    await tester.enterText(_field('email'), ' meera@example.test ');
    await _shoot(tester, 'connect-form');
    await _tap(tester, 'Ask to connect');
    expect(server.sent('POST', '/api/connections'), {'email': 'meera@example.test'});

    await _tap(tester, 'Join with a link');
    await tester.enterText(_field('link'), 'https://elsewhere.test/join');
    await _tap(tester, 'Continue');
    expect(find.text('This is not a whole invite link. Copy all of it.'), findsOneWidget);
    await tester.enterText(_field('link'), 'https://elsewhere.test/join#only-for-someone-new-1');
    await _tap(tester, 'Continue');
    expect(find.textContaining('This invite is for someone new.'), findsOneWidget);
    await tester.enterText(_field('link'), 'https://elsewhere.test/join#made-up-code-of-a-link');
    await _tap(tester, 'Continue');
    expect(find.text('Join Shah family'), findsOneWidget);
    expect(server.log, isNot(contains('POST /api/links/accept')));
    await _tap(tester, 'Join');
    expect(server.sent('POST', '/api/links/accept'), {'token': 'made-up-code-of-a-link'});
    expect(find.text('Shah family'), findsOneWidget);
    expect(find.bySemanticsLabel('Remove Ravi Rao'), findsNothing);

    await _tap(tester, 'New family space');
    await _tap(tester, 'Create space');
    expect(find.text('Enter a name.'), findsOneWidget);
    await tester.enterText(_field('name'), 'Home');
    await _tap(tester, 'Ravi Rao');
    await _tap(tester, 'Can look');
    await _shoot(tester, 'family-form');
    await _tap(tester, 'Create space');
    expect(server.sent('POST', '/api/spaces'), {
      'name': 'Home',
      'members': [
        {'userId': 'u2', 'role': 'viewer'},
      ],
    });
  });

  testWidgets('manages who is in a family', (tester) async {
    final server = FakeServer()..hasFamily = true;
    await _home(tester, server);
    await _openSection(tester, 'People');
    await tester.ensureVisible(find.bySemanticsLabel('Ravi Rao: Can look'));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Ravi Rao: Can look'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'family-role');
    await _tap(tester, 'Can add and change');
    expect(server.sent('PATCH', '/api/spaces/${FakeServer.family}/members/u2'), {'role': 'editor'});
    await tester.tap(find.bySemanticsLabel('Ravi Rao: Can add and change'));
    await tester.pumpAndSettle();
    await tester.tapAt(const Offset(20, 20));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Remove Ravi Rao'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect(server.log, contains('DELETE /api/spaces/${FakeServer.family}/members/u2'));

    await _tap(tester, 'Invite');
    await _shoot(tester, 'family-invite');
    await _tap(tester, 'Can add and change');
    await _scrollTo(tester, find.bySemanticsLabel('Invite Ravi Rao'));
    await tester.tap(find.bySemanticsLabel('Invite Ravi Rao'));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/contacts/invite'), {
      'spaceId': FakeServer.family,
      'role': 'editor',
      'userId': 'u2',
    });
    expect(find.text('Invited'), findsOneWidget);
    await _scrollTo(tester, find.text('Make a link'));
    await _tap(tester, 'Make a link');
    expect(server.sent('POST', '/api/invites'), {
      'target': {'spaceId': FakeServer.family, 'role': 'editor'},
    });
    await _scrollTo(tester, find.textContaining('/join/made-up-code'));
    await tester.ensureVisible(_field('email'));
    await tester.pumpAndSettle();
    await tester.enterText(_field('email'), 'new@example.test');
    await tester.ensureVisible(find.text('Email an invite'));
    await _tap(tester, 'Email an invite');
    expect(server.sent('POST', '/api/invites')['email'], 'new@example.test');
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _tap(tester, 'Leave');
    expect(find.text('Leave Rao family? You will no longer see its money.'), findsOneWidget);
    await _tap(tester, 'Leave');
    expect(find.text('No family space yet'), findsOneWidget);
  });

  testWidgets('writes down what the family needs, and says who may read it', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Family handover');
    await _shoot(tester, 'handover');
    await _tap(tester, 'Ask to read it');
    expect(find.textContaining('They are told at once, and by email.'), findsOneWidget);
    await _tap(tester, 'Ask to read it');
    expect(server.log, contains('POST /api/handover/from/u2/ask'));
    await _tap(tester, 'Take back');
    expect(server.log, contains('DELETE /api/handover/from/u2/ask'));

    await _tap(tester, 'Add');
    await _tap(tester, '30 days');
    await _tap(tester, '60 days');
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/handover/trustees/u2'), {'waitDays': 60});
    await _tap(tester, 'Meera Rao');
    await _shoot(tester, 'handover-trustee');
    await _tap(tester, 'Do not trust any more');
    expect(server.log, contains('DELETE /api/handover/trustees/u3'));

    await _scrollTo(tester, find.text('All of it is still right'));
    await tester.enterText(_field('letter'), 'Call Ravi first.');
    await tester.pumpAndSettle();
    await _shoot(tester, 'handover-letter');
    await tester.ensureVisible(find.text('Save'));
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/handover/plan'), {'letter': 'Call Ravi first.', 'showAmounts': true});

    await _scrollTo(tester, find.text('Add something else'));
    expect(find.text('1 of 2 have no nominee written down.'), findsOneWidget);
    await _tap(tester, 'Add something else');
    await tester.enterText(_field('name'), 'Will');
    await tester.enterText(_field('papers'), 'With the lawyer');
    await _shoot(tester, 'handover-note');
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/handover/notes'), {
      'id': null,
      'accountId': null,
      'title': 'Will',
      'fields': {'nominee': '', 'papers': 'With the lawyer', 'contact': '', 'note': ''},
    });
    await _scrollTo(tester, find.text('Bank locker'));
    await _shoot(tester, 'handover-things');
    await _tap(tester, 'Bank locker');
    await _scrollTo(tester, find.text('Delete'));
    await _tap(tester, 'Delete');
    expect(server.log, contains('DELETE /api/handover/notes/n2'));
    await _toTop(tester);
    await _tap(tester, 'What they would see');
    expect(find.text('This is what the people you trust would see.'), findsOneWidget);
    await _shoot(tester, 'handover-reader');
    await _scrollTo(tester, find.text('Cards to cancel'));
    await _shoot(tester, 'handover-reader-end');
  });

  testWidgets('says no to someone who asks for the handover, and reads what is open', (tester) async {
    final server = FakeServer()
      ..askedMe = 'waiting'
      ..askedBy = 'open';
    await _home(tester, server);
    expect(find.text('Without an answer from you, it opens on 29 Jan 2027.'), findsOneWidget);
    await _tap(tester, 'Let them read it');
    await _tap(tester, 'Cancel');
    expect(server.log, isNot(contains('POST /api/handover/trustees/u3/answer')));
    await _tap(tester, 'I am fine, say no');
    expect(server.sent('POST', '/api/handover/trustees/u3/answer'), {'allow': false});
    expect(find.text('Meera Rao asks to read your handover'), findsNothing);
    await _openSection(tester, 'Family handover');
    await _tap(tester, 'Read it');
    expect(server.log.last, 'POST /api/handover/from/u2/read');
    expect(find.text('Handover of Ravi Rao'), findsOneWidget);
    expect(find.textContaining('50100000001234'), findsOneWidget);
  });

  testWidgets('shows where the money went, and leads to the transactions behind it', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Reports');
    await _shoot(tester, 'reports');
    final month = Day.today().startOfMonth;
    expect(server.asked('/api/report'), containsPair('day', month));
    expect(find.textContaining('₹2,180 more than'), findsOneWidget);
    expect(find.text('59% of what was spent, ₹1,000 less than before'), findsOneWidget);
    expect(tester.widget<IconButton>(find.widgetWithIcon(IconButton, LucideIcons.chevronRight)).onPressed, isNull);
    await tester.tap(find.byTooltip('Earlier'));
    await tester.pumpAndSettle();
    expect(server.asked('/api/report'), containsPair('day', month.plusMonths(-1)));
    await _tap(tester, 'Financial year');
    expect(server.asked('/api/report'), containsPair('period', 'fy'));
    expect(server.asked('/api/report')['day'], endsWith('-04-01'));
    await _scrollTo(tester, find.text('12 times'));
    await _shoot(tester, 'reports-end');
    // Taps on a month open it.
    final bars = find.bySemanticsLabel(RegExp('^${month.plusMonths(-2).month('en')}: Spent'));
    await tester.ensureVisible(bars);
    await tester.pumpAndSettle();
    await tester.tap(bars);
    await tester.pumpAndSettle();
    expect(
      server.asked('/api/report'),
      allOf(containsPair('period', 'month'), containsPair('day', month.plusMonths(-2))),
    );
    await _scrollTo(tester, find.text('Blinkit'));
    await _tap(tester, 'Blinkit');
    expect(find.byType(ReportsPage), findsNothing);
    expect(
      server.asked('/api/transactions'),
      allOf(
        containsPair('search', 'Blinkit'),
        containsPair('type', 'expense'),
        containsPair('from', month.plusMonths(-2)),
      ),
    );
  });

  testWidgets('puts a dashboard together from an example, and changes its cards', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Custom dashboards');
    await _shoot(tester, 'dashboards-first');
    await _tap(tester, 'Start with an example');
    await _shoot(tester, 'dashboard');
    final saved = server.insights.dashboards.single;
    expect(saved['name'], 'My dashboard');
    expect((saved['cards']! as List).length, 7);
    final id = '${saved['id']}';

    await _tap(tester, 'This month');
    await _tap(tester, 'Last 90 days');
    expect(
      server.sent('PUT', '/api/dashboards/$id'),
      allOf(containsPair('period', 'last_90_days'), containsPair('version', 1)),
    );
    await _scrollTo(tester, find.text('Spent by month'));
    await _shoot(tester, 'dashboard-charts');
    await tester.tap(find.byTooltip('Table: Spent by month'));
    await tester.pumpAndSettle();
    expect(find.text('Total'), findsOneWidget);
    await _shoot(tester, 'dashboard-table');
    await _scrollTo(tester, find.text('Net worth'));
    await _shoot(tester, 'dashboard-end');

    await _toTop(tester);
    await tester.tap(find.byTooltip('Edit'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Change card: Received'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'dashboard-menu');
    await _tap(tester, 'Move up');
    List<Object?> order() => [for (final card in inOrderOf(server.insights.dashboards.single)) card['measure']];
    expect(order().take(3), ['received', 'spent', 'kept']);
    await _tap(tester, 'Undo');
    expect(order().take(3), ['spent', 'received', 'kept']);
    await tester.tap(find.byTooltip('Change card: Received'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Remove');
    expect((server.insights.dashboards.single['cards']! as List).length, 6);

    await _tap(tester, 'Add a card');
    await _shoot(tester, 'card-form');
    await _tap(tester, 'By');
    await _tap(tester, 'Shop or person');
    await _tap(tester, 'Ring');
    await _scrollTo(tester, find.text('Name, time, filters'));
    await _tap(tester, 'Name, time, filters');
    await _scrollTo(tester, _field('name'));
    await tester.enterText(_field('name'), 'Shops');
    await _scrollTo(tester, find.text('Travel'));
    await _tap(tester, 'Travel');
    await _shoot(tester, 'card-form-filters');
    await tester.tap(find.widgetWithText(FilledButton, 'Add a card'));
    await tester.pumpAndSettle();
    final added = (server.insights.dashboards.single['cards']! as List).cast<Map<String, Object?>>().firstWhere(
      (card) => card['title'] == 'Shops',
    );
    expect(
      added,
      allOf(containsPair('group', 'payee'), containsPair('look', 'donut'), containsPair('categories', ['Travel'])),
    );
  });

  testWidgets('says when a dashboard was changed elsewhere, and makes, renames and deletes one', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Custom dashboards');
    await _tap(tester, 'Start empty');
    expect(find.text('No cards yet'), findsOneWidget);
    await _tap(tester, 'Add a card');
    await _tap(tester, 'A note');
    await tester.enterText(_field('text'), 'Ask about the loan.');
    await tester.pump();
    server.insights.isChangedElsewhere = true;
    await tester.tap(find.widgetWithText(FilledButton, 'Add a card'));
    await tester.pumpAndSettle();
    expect(find.text('This dashboard was changed somewhere else.'), findsOneWidget);
    await _shoot(tester, 'dashboard-conflict');
    await _tap(tester, 'Reload');
    expect(find.text('No cards yet'), findsOneWidget);

    await _tap(tester, 'Page settings');
    await tester.enterText(_field('name'), 'House');
    await _shoot(tester, 'dashboard-settings');
    await _tap(tester, 'Close');
    await _tap(tester, 'Done');
    expect(server.insights.dashboards.single, allOf(containsPair('name', 'House'), containsPair('spacing', 'close')));
    await _tap(tester, 'House');
    await _tap(tester, 'New dashboard');
    expect(server.insights.dashboards.last['name'], 'Dashboard 2');
    await _tap(tester, 'Page settings');
    await _tap(tester, 'Delete this dashboard');
    await _tap(tester, 'Delete this dashboard');
    expect(server.insights.dashboards.single['name'], 'House');
    expect(find.text('House'), findsOneWidget);
  });

  testWidgets('shows what to ask the bank about, and compares its interest', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Bank check');
    await _shoot(tester, 'bank-check');
    expect(find.textContaining('Got dearer. ₹499 before, ₹649 since'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Mark Airtel as done'));
    await tester.pumpAndSettle();
    expect(server.sent('PUT', '/api/checks/done'), {'spaceId': FakeServer.space, 'key': 'f2', 'done': true});
    expect(find.text('Airtel'), findsNothing);
    await _scrollTo(tester, find.text('Show 2 done'));
    await _tap(tester, 'Show 2 done');
    await _scrollTo(tester, find.text('Rate 3%'));
    await _shoot(tester, 'bank-check-end');
    await _tap(tester, 'Rate 3%');
    await tester.enterText(find.byType(MoneyInput), '25');
    await _tap(tester, 'Save');
    expect(find.text('Enter a rate between 0.01 and 20.'), findsOneWidget);
    await tester.enterText(find.byType(MoneyInput), '3.25');
    await _shoot(tester, 'bank-rate');
    await _tap(tester, 'Save');
    expect(server.sent('PUT', '/api/checks/rates/${FakeServer.bank}'), {'rate': 325});
    expect(find.text('Rate 3.25%'), findsOneWidget);
  });

  testWidgets('has one group of the menu open at a time, and remembers it', (tester) async {
    await _home(tester, FakeServer());
    Future<void> openMenu() async {
      await tester.tap(find.byType(OwnAvatar).last);
      await tester.pumpAndSettle();
    }

    await openMenu();
    expect(find.text('Statements'), findsOneWidget);
    await _tap(tester, 'Plan');
    await _shoot(tester, 'menu-plan');
    expect(find.text('Statements'), findsNothing);
    await _tap(tester, 'Budgets');
    expect(find.byType(MenuSheet), findsNothing);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await openMenu();
    expect(find.text('Budgets'), findsOneWidget);
    await _tap(tester, 'Plan');
    expect(find.text('Budgets'), findsNothing);

    await _openSettings(tester);
    await _shoot(tester, 'settings');
    await _tap(tester, 'This device');
    await _shoot(tester, 'settings-device');
    expect(find.text('Login and security'), findsNothing);
    await _tap(tester, 'Light');
    expect(find.text('Hide amounts'), findsOneWidget);
    // The way back from a page of the settings leads to the settings.
    await _tap(tester, 'Connections');
    await _tap(tester, 'API keys');
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.byType(SettingsPage), findsOneWidget);
  });

  testWidgets('leaves out what is turned off on the server', (tester) async {
    await _home(tester, FakeServer()..hasPlans = false);
    await tester.tap(find.byType(OwnAvatar));
    await tester.pumpAndSettle();
    expect(find.text('Budgets'), findsNothing);
    expect(find.text('Plan'), findsNothing);
    expect(find.text('Wealth'), findsOneWidget);
  });

  testWidgets('fits a tablet', (tester) async {
    await _home(tester, FakeServer(), size: const Size(1180, 820));
    await _shoot(tester, 'tablet');
    await tester.tap(find.byIcon(LucideIcons.plus));
    await tester.pumpAndSettle();
    await _shoot(tester, 'tablet-add');
  });

  testWidgets('goes straight to the server in the home network, and only after it showed who it is', (tester) async {
    final server = FakeServer(origin: 'https://money.example.com');
    await _home(tester, server);
    await tester.tap(find.byType(OwnAvatar).last);
    await tester.pumpAndSettle();
    await _shoot(tester, 'menu');
    await _openSettings(tester);
    await _tap(tester, 'This device');
    await _tap(tester, 'Home network');
    Future<void> save(String address, String answer) async {
      await tester.enterText(find.byType(TextField), address);
      await _tap(tester, 'Save');
      expect(find.textContaining(answer), findsOneWidget, reason: answer);
    }

    await save('money.example.com', 'already uses this address');
    await save('192.168.1.20:7227', 'No server answers');
    server
      ..isAtHome = true
      ..isStranger = true;
    await save('192.168.1.20:7227', 'not your server');
    await _shoot(tester, 'home-network-wrong');
    server.knowsHome = false;
    await save('192.168.1.20:7227', 'newer version');
    server
      ..knowsHome = true
      ..isStranger = false;
    expect(server.atHome.where((request) => request.headers.containsKey('cookie')), isEmpty);
    await save('192.168.1.20:7227', 'Connected in your home network');
    await _shoot(tester, 'home-network');

    // Opened again later, at home and somewhere else.
    for (final isAtHome in [true, false]) {
      await tester.pumpWidget(const SizedBox());
      server
        ..isAtHome = isAtHome
        ..requests.clear();
      await _open(tester, server);
      expect(find.byType(HomePage), findsOneWidget);
      final used = server.requests.lastWhere((request) => request.url.path == '/api/me').url.origin;
      expect(used, isAtHome ? server.homeOrigin : server.origin);
    }

    await tester.tap(find.byType(OwnAvatar).last);
    await tester.pumpAndSettle();
    await _openSettings(tester);
    await _tap(tester, 'This device');
    expect(find.textContaining('Connected through https://money.example.com'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.byType(OwnAvatar).last);
    await tester.pumpAndSettle();
    server.isSessionOver = true;
    await _tap(tester, 'Log out');
    expect(find.textContaining('password goes to http://192.168.1.20:7227'), findsOneWidget);
  });

  testWidgets('hides every amount when asked to', (tester) async {
    await _home(tester, FakeServer());
    await tester.tap(find.byTooltip('Hide amounts'));
    await tester.pumpAndSettle();
    for (final tab in ['Home', 'Transactions', 'Accounts']) {
      await _tap(tester, tab);
      // The steps of a filter are nobody's money.
      final amounts = find.textContaining(RegExp(r'[₹$]\d')).evaluate();
      expect(amounts.where((text) => text.findAncestorWidgetOfExactType<FilterPill>() == null), isEmpty, reason: tab);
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

  for (final language in ['hi', 'de', 'es', 'fr']) {
    testWidgets('fits the pages of the menu on a small phone with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = language == 'de' ? 3.1 : 1.5;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      await _home(tester, FakeServer(), size: const Size(320, 568));
      for (final (icon, name) in [
        (LucideIcons.split, 'splitting'),
        (LucideIcons.scale, 'net-worth'),
        (LucideIcons.gauge, 'budgets'),
        (LucideIcons.receiptText, 'bills'),
        (LucideIcons.calendarDays, 'calendar'),
        (LucideIcons.goal, 'goals'),
        (LucideIcons.chartCandlestick, 'investments'),
        (LucideIcons.handCoins, 'loans'),
      ]) {
        await tester.tap(find.byType(OwnAvatar));
        await tester.pumpAndSettle();
        await _openRow(tester, find.widgetWithIcon(MenuRow, icon));
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 4; i++) {
          await tester.fling(find.byType(Scrollable).last, const Offset(0, -500), 2000);
          await tester.pumpAndSettle();
        }
        await _shoot(tester, 'small-$name-end-$language');
        final add = find.descendant(of: find.byType(AppBar), matching: find.byIcon(LucideIcons.plus));
        if (add.evaluate().isNotEmpty) {
          await tester.tap(add);
          await tester.pumpAndSettle();
          await _shoot(tester, 'small-$name-form-$language');
          for (var i = 0; i < 2; i++) {
            await tester.fling(find.byType(Scrollable).hitTestable().first, const Offset(0, -500), 2000);
            await tester.pumpAndSettle();
          }
          await tester.tap(find.byType(CloseButton));
          await tester.pumpAndSettle();
        }
        await tester.tap(find.byType(BackButton));
        await tester.pumpAndSettle();
      }
    });
  }

  testWidgets('asks about what came in by itself, once each', (tester) async {
    final server = FakeServer()..files.waiting();
    await _home(tester, server);
    await tester.tap(find.textContaining('6 new payments'));
    await tester.pumpAndSettle();
    expect(find.textContaining('far more than you usually pay'), findsOneWidget);
    await _shoot(tester, 'review');

    // The bank names a known account, so one tap is enough.
    await _tap(tester, 'Add it');
    expect(server.sent('POST', '/api/messages/m1/account'), {'accountId': FakeServer.bank});
    expect(find.text('Fresh Fields'), findsNothing);
    final save = find.widgetWithText(FilledButton, 'Save').first;
    expect(tester.widget<FilledButton>(save).onPressed, isNull);
    await tester.tap(find.text('Choose the account').first);
    await tester.pumpAndSettle();
    // Nothing in another currency, and no funds.
    expect(find.text('Travel dollars'), findsNothing);
    await _tap(tester, 'ICICI Credit Card');
    expect(find.textContaining('Messages about 9999 go there'), findsOneWidget);
    await tester.tap(save);
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/messages/m2/account'), {'accountId': FakeServer.card});
    await _tap(tester, 'Leave out');
    expect(server.log, contains('DELETE /api/messages/m3'));

    expect(find.text('Are these 3 right?'), findsOneWidget);
    await _tap(tester, 'Groceries');
    await _tap(tester, 'Travel');
    await _tap(tester, 'Always put “Blinkit” into Travel');
    await _shoot(tester, 'review-rows');
    await tester.tap(find.widgetWithText(FilledButton, 'Right').first);
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/review/t1'), {'category': 'Travel', 'always': 'Blinkit'});
    await _tap(tester, 'All are right');
    await tester.tap(find.descendant(of: find.byType(AlertDialog), matching: find.text('All are right')));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/review/all'), {'space': 'all'});
    expect(find.text('Nothing to check'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.textContaining('to check'), findsNothing);
  });

  testWidgets('keeps a photo and a PDF with a transaction, and opens the statement it came from', (tester) async {
    final server = FakeServer()..files.kept();
    await _home(tester, server);
    await _tap(tester, 'Transactions');
    await _tap(tester, 'Swiggy');
    Future<void> add(String how) async {
      await _scrollTo(tester, find.text('Add a photo or PDF'));
      await _tap(tester, 'Add a photo or PDF');
      await _tap(tester, how);
    }

    server.phone.problem = PhoneFileProblem.refused;
    await add('Take a photo');
    expect(find.textContaining('could not be opened. Look in the settings'), findsOneWidget);
    server.phone.problem = null;
    await add('Take a photo');
    await add('Choose a PDF');
    final sent = server.requests.where((request) => request.method == 'POST').toList();
    expect([for (final request in sent) request.url.queryParameters['name']], ['receipt.png', 'warranty.pdf']);
    expect(sent.first.bodyBytes, server.phone.photo!.bytes);
    await _shoot(tester, 'files');

    await _tap(tester, 'warranty.pdf');
    await _tap(tester, 'HDFC December 2026.pdf');
    expect([for (final file in server.phone.opened) file.name], ['warranty.pdf', 'HDFC December 2026.pdf']);
    await tester.tap(find.byTooltip('Delete receipt.png'));
    await tester.pumpAndSettle();
    await tester.tap(find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await tester.pumpAndSettle();
    expect(server.log, contains('DELETE /api/files/f1'));
    expect(find.byTooltip('Delete receipt.png'), findsNothing);
  });

  testWidgets('lists the kept statements, and saves the passwords that open them', (tester) async {
    final server = FakeServer()..files.kept();
    await _home(tester, server);
    await _openSection(tester, 'Statements');
    await _shoot(tester, 'statements');
    await _tap(tester, 'Card.csv');
    expect(server.phone.opened.single.name, 'Card.csv');
    await _tap(tester, 'All accounts');
    await _tap(tester, 'HDFC Savings');
    expect(find.text('Card.csv'), findsNothing);
    await tester.tap(find.byTooltip('Delete HDFC December 2026.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await tester.pumpAndSettle();
    expect(server.log, contains('DELETE /api/statements/s1'));
    expect(find.text('Card.csv'), findsOneWidget);

    await _scrollTo(tester, find.text('CAS'));
    expect(find.text('made-up 12'), findsNothing);
    await _tap(tester, 'Show');
    expect(find.text('made-up 12'), findsOneWidget);
    await tester.pump(const Duration(seconds: 31));
    expect(find.text('made-up 12'), findsNothing);
    await _toTop(tester);
    await _scrollTo(tester, find.widgetWithText(TextButton, 'Add'));
    await tester.tap(find.widgetWithText(TextButton, 'Add'));
    await tester.pumpAndSettle();
    await tester.enterText(_field('label'), 'Axis card');
    await tester.enterText(_field('hint'), 'Date of birth');
    await _shoot(tester, 'file-password');
    await _tap(tester, 'Save');
    expect(server.sent('POST', '/api/file-passwords'), {
      'label': 'Axis card',
      'password': null,
      'hint': 'Date of birth',
    });
    await _scrollTo(tester, find.text('Axis card'));
  });

  PhoneFile fileNamed(String name) => PhoneFile(name, Uint8List.fromList(utf8.encode('made up')));

  testWidgets('imports a statement after a look at its rows, keeps the original, and takes it back', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('December.csv');
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _shoot(tester, 'import');
    await _tap(tester, 'Choose file');
    expect(server.imports.reader.asked, ['recognise', 'open']);
    expect(find.text('5 rows to check.'), findsOneWidget);
    await _shoot(tester, 'import-rows');
    // 50,370 is there already, and 49,630 comes with the rows that are new.
    expect(find.textContaining('Matches your bank:'), findsOneWidget);
    expect(find.text('Import 5 rows'), findsOneWidget);

    await _scrollTo(tester, find.text('Not sure. Goes to your review list').first);
    await tester.tap(find.text('Other spending').first);
    await tester.pumpAndSettle();
    await _shoot(tester, 'import-target');
    await _tap(tester, 'Groceries');
    expect(find.text('Groceries'), findsNWidgets(2), reason: 'one choice counts for all rows of a shop');
    await _scrollTo(tester, find.textContaining('Same as Lunch'));
    await _shoot(tester, 'import-rows-2');
    await _scrollTo(tester, find.text('Old Bookshop'));
    await _tap(tester, 'Old Bookshop');
    await _tap(tester, 'Import 4 rows');

    final sent = server.sent('POST', '/api/imports');
    expect(sent, allOf(containsPair('accountId', FakeServer.bank), containsPair('keepBalance', true)));
    expect(sent['choices'], [
      {
        'line': 2,
        'action': 'add',
        'target': {'category': 'Groceries'},
        'unsure': false,
      },
      {
        'line': 3,
        'action': 'add',
        'target': {'category': 'Groceries'},
        'unsure': true,
      },
      {'line': 4, 'action': 'same', 'transactionId': 't1'},
      {
        'line': 5,
        'action': 'add',
        'target': {'category': 'Salary'},
        'unsure': false,
      },
    ]);
    expect(find.textContaining('Added 3 rows.'), findsOneWidget);
    expect(find.text('The original file is kept for you.'), findsOneWidget);
    final kept = server.requests.lastWhere((request) => request.url.path == '/api/statements');
    expect(kept.url.queryParameters, {'name': 'December.csv', 'import': 'b1'});
    await _shoot(tester, 'import-done');
    await _tap(tester, 'Undo import');
    expect(server.log, contains('DELETE /api/imports/b1'));
    expect(find.textContaining('Added 3 rows.'), findsNothing);
  });

  testWidgets('asks for the password and the account of a statement, and lets its columns be changed', (tester) async {
    final server = FakeServer()
      ..phone.statement = fileNamed('locked.pdf')
      ..imports.isKnown = true;
    server.imports.reader
      ..password = 'made up'
      ..accountId = null
      ..doubts = ['2026-12-30'];
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    expect(find.text('Password of locked.pdf'), findsOneWidget);
    await tester.enterText(_field('password'), 'wrong');
    await tester.tap(find.widgetWithText(FilledButton, 'Open file'));
    await tester.pumpAndSettle();
    expect(find.textContaining('That password does not open'), findsOneWidget);
    await _shoot(tester, 'import-password');
    await tester.enterText(_field('password'), 'made up');
    await _tap(tester, 'Remember the password for the next file. It is saved encrypted on your server.');
    await tester.tap(find.widgetWithText(FilledButton, 'Open file'));
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/file-passwords'), containsPair('label', 'HDFC Bank 1234'));

    expect(find.textContaining('looks like HDFC Bank 1234.'), findsOneWidget);
    await _tap(tester, 'Choose the account');
    await _tap(tester, 'HDFC Savings');
    await _shoot(tester, 'import-account');
    await _tap(tester, 'Continue');
    expect(find.textContaining('do not fit on 30 Dec 2026'), findsOneWidget);
    expect(find.text('You already have everything in this file.'), findsOneWidget);

    await _tap(tester, 'Open this if dates, names or amounts look wrong.');
    await _tap(tester, 'Two columns, out and in');
    await _tap(tester, 'One column');
    await _shoot(tester, 'import-columns');
    await _tap(tester, 'Continue');
    final mapping = server.sent('POST', '/api/imports/preview')['mapping'];
    expect(mapping, allOf(containsPair('amount', 2), containsPair('moneyOut', null), containsPair('moneyIn', null)));
    await _tap(tester, 'Keep the original file');
    final kept = server.requests.lastWhere((request) => request.url.path == '/api/statements');
    expect(kept.url.queryParameters, {'name': 'locked.pdf', 'account': FakeServer.bank});
  });

  testWidgets('makes a new account from a statement of one that is not there', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('card.csv');
    server.imports
      ..hasBalance = false
      ..reader.accountId = null;
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    await _tap(tester, 'Choose the account');
    await _tap(tester, 'Create a new account');
    expect(find.text('HDFC Bank 1234'), findsOneWidget, reason: 'named after the file');
    await _tap(tester, 'Credit card');
    await _shoot(tester, 'import-new-account');
    await _tap(tester, 'Continue');
    final made = {'spaceId': FakeServer.space, 'name': 'HDFC Bank 1234', 'kind': 'card'};
    final asked = server.sent('POST', '/api/imports/preview');
    expect([asked['accountId'], asked['newAccount']], [null, made]);

    expect(find.textContaining('This import also makes a new account, HDFC Bank 1234.'), findsOneWidget);
    await tester.enterText(_field('end'), '9000');
    await tester.pumpAndSettle();
    expect(find.textContaining('Its balance will be −₹9,000.'), findsOneWidget);
    await _shoot(tester, 'import-new-rows');
    await _tap(tester, 'Import 5 rows');
    expect(server.sent('POST', '/api/imports')['newAccount'], {...made, 'balance': -900000});
  });

  testWidgets('sends a statement to AI only after showing what goes where', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('unusual.pdf');
    server.imports.model = {'model': 'made-up', 'host': 'ai.example.test', 'isLocal': false};
    server.imports.reader.failure = const ReaderFailure(ReaderTrouble.other, 'This file could not be read.');
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    expect(find.text('This file could not be read.'), findsOneWidget);
    await _tap(tester, 'Read it with AI');
    expect(find.textContaining('This goes to ai.example.test, a company outside your server.'), findsOneWidget);
    expect(server.log, isNot(contains('POST /api/imports/read')));
    await _shoot(tester, 'import-ai');
    await tester.enterText(_field('text'), '30/12/2026 CORNER SHOP 250.00');
    await _tap(tester, 'Send and read');
    expect(server.sent('POST', '/api/imports/read'), {
      'accountId': FakeServer.bank,
      'text': '30/12/2026 CORNER SHOP 250.00',
    });
    expect(find.textContaining('1 row made no sense and were left out. Look twice at 30 Dec 2026'), findsOneWidget);
    expect(find.text('Import 5 rows'), findsOneWidget);
  });

  testWidgets('has a scan read by the server, and makes an expense of a receipt', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('scan.pdf');
    server.imports
      ..canScan = true
      ..category = 'Groceries';
    server.imports.reader
      ..failure = const ReaderFailure(ReaderTrouble.noTransactions, 'No transactions were found.')
      ..pictures = ['aGVsbG8='];
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    expect(server.sent('POST', '/api/imports/scan'), {'picture': 'aGVsbG8='});
    expect(find.textContaining('The amounts fit the printed balance.'), findsOneWidget);
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();
    await tester.pageBack();
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Add'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Scan a bill');
    expect(find.textContaining('but the day could not be found'), findsOneWidget);
    await _pause(tester);
    expect(find.text('249.50'), findsOneWidget);
    await _shoot(tester, 'receipt');
    await _tap(tester, 'Save');
    expect(
      server.sent('POST', '/api/transactions'),
      allOf(
        containsPair('amount', 24950),
        containsPair('description', 'Corner Shop'),
        containsPair('category', 'Groceries'),
      ),
    );
    final bill = server.requests.lastWhere((request) => request.url.path.endsWith('/files'));
    expect(bill.url.queryParameters, {'name': 'receipt.png'});
  });

  testWidgets('imports the funds of a CAS, and takes them back', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('cas.pdf');
    server.accounts.add(FakeServer.account('funds', 'Parag Parikh', 'investment', 0));
    server.imports.reader
      ..kind = 'cas'
      ..password = 'made up';
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    await tester.enterText(_field('password'), 'made up');
    await tester.tap(find.widgetWithText(FilledButton, 'Open file'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Choose the account');
    expect(find.text('Zerodha'), findsNothing, reason: 'it holds stocks');
    await _tap(tester, 'Parag Parikh');
    expect(find.textContaining('1 Apr 2024 to 24 Dec 2026, into Parag Parikh.'), findsOneWidget);
    await _shoot(tester, 'cas');
    expect(find.text('Changed (1)'), findsOneWidget);
    expect(find.textContaining('Here 700, will be 759.077 (+59.077)'), findsOneWidget);
    await _scrollTo(tester, find.text('Example Liquid Fund'));
    await _tap(tester, 'Example Liquid Fund');
    await _shoot(tester, 'cas-2');
    await _tap(tester, 'Import 1 fund');
    expect(server.sent('POST', '/api/investments/statements'), {
      'accountId': 'funds',
      'rows': ['MADE UP cas'],
      'indexes': [0],
    });
    expect(find.textContaining('Imported 1 fund. 9 lines were added.'), findsOneWidget);
    final kept = server.requests.lastWhere((request) => request.url.path == '/api/statements');
    expect(kept.url.queryParameters, {'name': 'cas.pdf', 'holdings': 'h1'});
    await _shoot(tester, 'cas-done');
    await _tap(tester, 'Undo import');
    expect(server.log, contains('DELETE /api/investments/imports/h1'));
    expect(find.text('Import a statement'), findsOneWidget);
  });

  testWidgets('imports a CAS without an account for it', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('cas.pdf');
    server.accounts.removeWhere((account) => account['kind'] == 'investment');
    server.imports.reader.kind = 'cas';
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    expect(find.textContaining('This is a new account.'), findsOneWidget);
    await _shoot(tester, 'cas-new');
    await _tap(tester, 'Import 2 funds');
    final sent = server.sent('POST', '/api/investments/statements');
    expect(sent['newAccount'], {'spaceId': FakeServer.space, 'name': 'Mutual funds'});
    expect(sent, isNot(contains('accountId')));
  });

  testWidgets('imports each part of a demat CAS into its own account', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('demat.pdf');
    server.accounts.add(FakeServer.account('funds', 'Parag Parikh', 'investment', 0));
    server.imports
      ..reader.kind = 'demat'
      ..pastHoldings = [
        {
          'id': 'h0',
          'account': 'Zerodha',
          'to': '2026-10-31',
          'createdAt': '2026-11-02T06:30:00.000Z',
          'canUndo': true,
          'fileId': 's1',
        },
      ];
    await _home(tester, server);
    await _openSection(tester, 'Investments');
    await tester.tap(find.byTooltip('Import investments'));
    await tester.pumpAndSettle();
    expect(find.text('Until 31 Oct 2026'), findsOneWidget);
    await _shoot(tester, 'investment-files');
    await _tap(tester, 'Choose file');
    expect(find.textContaining('left out: SUSPENDED LIMITED'), findsOneWidget);
    await tester.tap(find.text('Choose the account').first);
    await tester.pumpAndSettle();
    await _tap(tester, 'Zerodha');
    expect(find.textContaining('15.5 in the statement. Here 10.5, will be 15.5 (+5)'), findsOneWidget);
    await _shoot(tester, 'demat');
    await _scrollTo(tester, find.text('Import'));
    await _tap(tester, 'Import');
    expect(
      server.sent('POST', '/api/investments/statements/demat'),
      allOf(containsPair('ending', '5678'), containsPair('accountId', FakeServer.demat)),
    );
    expect(find.textContaining('2 holdings added or changed.'), findsOneWidget);
    await _scrollTo(tester, find.text('Choose the account'));
    await _tap(tester, 'Choose the account');
    await _tap(tester, 'Parag Parikh');
    await _scrollTo(tester, find.text('Import'));
    await _shoot(tester, 'demat-2');
    await _tap(tester, 'Import');
    expect(server.sent('POST', '/api/investments/statements')['indexes'], [0, 1]);
  });

  testWidgets('brings in a file of Wallet, with what was chosen for each account', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('wallet.csv');
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _scrollTo(tester, find.text('Wallet by BudgetBakers'));
    await _tap(tester, 'Wallet by BudgetBakers');
    await _tap(tester, 'Choose file');
    expect(find.text('3,610 rows from 4 Jan 2021 to 30 Dec 2026'), findsOneWidget);
    await _shoot(tester, 'wallet');
    await _scrollTo(tester, find.text('What do you owe on it today?'));
    await _shoot(tester, 'wallet-2');
    await _scrollTo(tester, find.text('New: Pets'));
    await _tap(tester, 'New: Pets');
    await _tap(tester, 'Groceries');
    await _tap(tester, 'Check what is new');
    final sent = server.sent('POST', '/api/imports/wallet/check');
    expect(sent['accounts'], [
      {
        'key': 'savings',
        'to': {'accountId': FakeServer.bank},
      },
      {
        'key': 'visa card',
        'to': {
          'create': {'name': 'Visa card', 'kind': 'card', 'balance': -250000},
        },
      },
      {
        'key': 'travel',
        'to': {
          'create': {'name': 'Travel', 'kind': 'bank', 'balance': 5000, 'rate': 92900000},
        },
      },
    ]);
    expect(sent['categories'], [
      {'key': 'pets', 'name': 'Groceries'},
      {'key': 'moved', 'name': 'Other spending'},
    ]);
    await _scrollTo(tester, find.textContaining('Like Swiggy'));
    await tester.tap(find.textContaining('Like Swiggy'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'wallet-check');
    expect(find.text('New account, From Visa card'), findsOneWidget);
    expect(find.text('New categories: Pets'), findsOneWidget);
    await _tap(tester, 'Import 3,501 transactions');
    expect(
      server.sent('POST', '/api/imports/wallet'),
      allOf(containsPair('fileName', 'wallet.csv'), containsPair('addAnyway', [14])),
    );
    expect(find.textContaining('3,501 rows'), findsOneWidget);
    await _tap(tester, 'Undo import');
    expect(server.log, contains('DELETE /api/imports/w1'));
  });

  testWidgets('connects a broker, and saves what it says after a login', (tester) async {
    final server = FakeServer();
    server.accounts.add(FakeServer.account('upstox', 'Upstox shares', 'investment', 0));
    server.outside.brokers = [FakeOutside.broker('b1', 'zerodha'), FakeOutside.broker('b2', 'indmoney')];
    await _home(tester, server);
    await _openSection(tester, 'Brokers');
    await _shoot(tester, 'brokers');
    await tester.tap(find.byTooltip('Connect a broker'));
    await tester.pumpAndSettle();
    expect(find.text('${server.origin}/investments/brokers'), findsOneWidget);
    await _shoot(tester, 'broker-connect');
    await tester.enterText(_field('key'), 'made-up-key');
    await tester.enterText(_field('secret'), 'made-up-secret');
    await _scrollTo(tester, find.text('Choose the account'));
    await _tap(tester, 'Choose the account');
    expect(find.text('Zerodha').hitTestable(), findsOneWidget, reason: 'a new one, as another broker is in the old');
    await _tap(tester, 'Upstox shares');
    await _tap(tester, 'Connect');
    expect(server.sent('POST', '/api/brokers'), {
      'broker': 'zerodha',
      'accountId': 'upstox',
      'key': 'made-up-key',
      'secret': 'made-up-secret',
    });

    server.phone.brokerAnswer = null;
    await tester.tap(find.text('Update').first);
    await tester.pumpAndSettle();
    expect(find.textContaining('was not finished'), findsOneWidget);
    expect(server.log, isNot(contains('POST /api/brokers/b1/read')));
    server.phone.brokerAnswer = 'once';
    await tester.tap(find.text('Update').first);
    await tester.pumpAndSettle();
    expect(server.sent('POST', '/api/brokers/b1/login')['state'], matches(RegExp(r'^[0-9a-f]{32}$')));
    expect(server.sent('POST', '/api/brokers/b1/read'), {'pass': 'once'});
    expect(find.textContaining('5 at your broker. New\nNo price came along.'), findsOneWidget);
    await _shoot(tester, 'broker-review');
    await _tap(tester, 'Save');
    expect(server.sent('POST', '/api/brokers/b1/import')['holdings'], [
      {'isin': 'INE000X01AA1', 'symbol': 'DEMOBANK', 'units': 50000, 'cost': 50000, 'price': null},
    ]);
    await _tap(tester, 'Undo import');
    expect(server.log, contains('DELETE /api/investments/imports/h8'));

    await tester.tap(find.text('Update').at(1));
    await tester.pumpAndSettle();
    await _tap(tester, 'Open www.indstocks.com');
    expect(server.phone.links.single.host, 'www.indstocks.com');
    await tester.enterText(find.byType(TextField), 'token from there');
    await tester.pumpAndSettle();
    await _tap(tester, 'Read shares');
    expect(server.sent('POST', '/api/brokers/b2/read'), {'pass': 'token from there'});
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Disconnect').first);
    await tester.pumpAndSettle();
    await _tap(tester, 'Disconnect');
    expect(server.log, contains('DELETE /api/brokers/b1'));
  });

  test('takes the code of a broker only for the login that was begun', () {
    final address = Uri.parse('https://money.example.test/investments/brokers?state=mine&request_token=once');
    expect(brokerCode(address, 'mine'), 'once');
    expect(brokerCode(address, 'other'), isNull);
    expect(brokerCode(Uri.parse('https://money.example.test/investments/brokers?state=mine&code=two'), 'mine'), 'two');
  });

  testWidgets('connects Gmail with the address Google ends at, looks for mail, and disconnects', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Bank mail');
    await _shoot(tester, 'gmail');
    await tester.enterText(_field('client'), 'made-up.apps.googleusercontent.com');
    await tester.enterText(_field('secret'), 'made-up-secret');
    await tester.runAsync(() async {
      await tester.tap(find.text('Continue'));
      await Future<void>.delayed(const Duration(milliseconds: 200));
    });
    await tester.pumpAndSettle();
    await _tap(tester, 'Open Google');
    expect(server.phone.links.single.host, 'accounts.google.com');
    await _shoot(tester, 'gmail-agree');
    await tester.enterText(_field('address'), 'http://127.0.0.1:47227/?state=made-up&code=abc');
    await _scrollTo(tester, find.text('Connect'));
    await _tap(tester, 'Connect');
    expect(server.sent('POST', '/api/gmail/finish'), {'address': 'http://127.0.0.1:47227/?state=made-up&code=abc'});
    expect(find.text('asha@example.test'), findsOneWidget);
    await _shoot(tester, 'gmail-connected');
    await _tap(tester, 'Look now');
    expect(server.log, contains('POST /api/gmail/sync'));
    await _tap(tester, 'Disconnect');
    await _tap(tester, 'Disconnect');
    expect(server.log, contains('DELETE /api/gmail'));
  });

  testWidgets('imports a statement from the mail by itself when a saved password opens it', (tester) async {
    final server = FakeServer()..files.kept();
    server.outside.mailed = [FakeOutside.statement()];
    server.imports.reader
      ..kind = 'demat'
      ..password = 'made-up 12';
    await _home(tester, server);
    expect(server.sent('POST', '/api/gmail/statements/m1/read'), {
      'rows': ['MADE UP demat'],
    });
    final kept = server.requests.lastWhere((request) => request.url.path == '/api/statements');
    expect(kept.url.queryParameters, {'name': 'CAS.pdf', 'holdings': 'h7'});
  });

  testWidgets('shows a statement from the mail that does not fit, and opens it', (tester) async {
    final server = FakeServer()
      ..outside.mailed = [
        FakeOutside.statement(status: 'held', doubts: ['gone']),
      ];
    server.accounts.add(FakeServer.account('funds', 'Parag Parikh', 'investment', 0));
    server.imports
      ..isOlder = true
      ..reader.kind = 'cas';
    await _home(tester, server);
    expect(server.log, isNot(contains('GET /api/gmail/statements/m1/file')));
    tester
        .state<NavigatorState>(find.byType(Navigator).first)
        .push(MaterialPageRoute<void>(builder: (_) => const ReviewPage()));
    await tester.pumpAndSettle();
    expect(find.text('CAS from cdslstatement.com'), findsOneWidget);
    expect(find.text('Something that is here is missing in it.'), findsOneWidget);
    await _shoot(tester, 'mailed');
    await _tap(tester, 'Open it');
    await _tap(tester, 'Choose the account');
    await _tap(tester, 'Parag Parikh');
    await _tap(tester, 'Import 2 funds');
    expect(server.sent('POST', '/api/gmail/statements/m1/close'), {'imported': true});
    await _tap(tester, 'Done');
    expect(find.text('CAS from cdslstatement.com'), findsNothing);
  });

  testWidgets('imports trades, with a split that the file does not have', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('trades.csv');
    await _home(tester, server);
    await _openSection(tester, 'Investments');
    await tester.tap(find.byTooltip('Import investments'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Choose file');
    await _tap(tester, 'Choose the account');
    await _tap(tester, 'Zerodha');
    expect(find.text('Import 2 stocks'), findsOneWidget);
    expect(find.text('New (1)'), findsOneWidget);
    expect(find.textContaining('Here 2, will be 12 (+10)'), findsOneWidget);
    expect(find.text('Changed (1)'), findsOneWidget);
    await _shoot(tester, 'trades');
    await _scrollTo(tester, find.text('Add what is missing'));
    await _tap(tester, 'Add what is missing');
    await tester.enterText(_field('to split'), '5');
    await _shoot(tester, 'trades-missing');
    await _tap(tester, 'Add');
    expect(find.text('Import 3 stocks'), findsOneWidget);
    await _scrollTo(tester, find.textContaining('1 became 5'));
    await _shoot(tester, 'trades-2');
    await _toTop(tester);
    await _tap(tester, 'Open this if stocks, dates or prices look wrong.');
    await _shoot(tester, 'trades-columns');
    await _tap(tester, 'Trade Type');
    await _tap(tester, 'Sales are negative');
    await _tap(tester, 'Continue');
    await _tap(tester, 'Import 3 stocks');
    final sent = server.sent('POST', '/api/investments/trades');
    expect(sent['keys'], ['infy', 'tcs', 'demobank']);
    expect(sent['mapping'], containsPair('side', null));
    expect((sent['extras'] as List).single, containsPair('key', 'demobank'));
    expect(find.textContaining('Imported 3 stocks. 7 trades were added.'), findsOneWidget);
  });

  testWidgets('fills in an EPF passbook from its PDF, and keeps the file', (tester) async {
    final server = FakeServer()..phone.statement = fileNamed('epf.pdf');
    server.imports.reader.kind = 'epf';
    await _home(tester, server);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, 'Choose file');
    expect(find.textContaining('Filled in for 31 Mar 2026.'), findsOneWidget);
    expect(find.text('1,80,575'), findsOneWidget);
    await _shoot(tester, 'passbook');
    await tester.tap(find.byType(FilledButton).last);
    await tester.pumpAndSettle();
    expect(
      server.sent('POST', '/api/assets'),
      allOf(containsPair('kind', 'epf'), containsPair('value', 18057500), containsPair('date', '2026-03-31')),
    );
    final kept = server.requests.lastWhere((request) => request.url.path == '/api/statements');
    expect(kept.url.queryParameters, {'name': 'epf.pdf', 'account': 'new'});
    expect(find.text('Saved, with the original file.'), findsOneWidget);
  });

  for (final (language, scale) in [('hi', 1.5), ('de', 3.1), ('es', 1.5), ('fr', 1.5)]) {
    testWidgets('fits accounts and cards on a small phone with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      await _home(tester, FakeServer(), size: const Size(320, 568));
      Future<void> look(String name) async {
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 4; i++) {
          await tester.fling(find.byType(Scrollable).hitTestable().last, const Offset(0, -500), 2000);
          await tester.pumpAndSettle();
        }
        await _shoot(tester, 'small-$name-end-$language');
      }

      Future<void> close() async {
        tester.state<NavigatorState>(find.byType(Navigator).first).pop();
        await tester.pumpAndSettle();
      }

      await tester.tap(find.byIcon(LucideIcons.landmark).last);
      await tester.pumpAndSettle();
      final addButton = find.byWidgetPredicate((widget) => widget is FilledButton);
      await _scrollTo(tester, addButton);
      await tester.tap(addButton);
      await tester.pumpAndSettle();
      await look('account-form');
      await close();
      await _scrollTo(tester, find.text('Travel dollars'));
      await _tap(tester, 'Travel dollars');
      await look('dollars');
      await close();
      await _scrollTo(tester, find.byType(TextButton));
      await tester.tap(find.byType(TextButton));
      await tester.pumpAndSettle();
      await look('cards');
      await tester.tap(find.byType(CardFace).hitTestable().last);
      await tester.pumpAndSettle();
      await look('card');
      await close();
      await tester.tap(find.descendant(of: find.byType(AppBar), matching: find.byIcon(LucideIcons.plus)));
      await tester.pumpAndSettle();
      await look('card-form');
      await close();
      await close();
      await _toTop(tester);
      await _scrollTo(tester, find.text('ICICI Credit Card'));
      await _tap(tester, 'ICICI Credit Card');
      await look('credit-card');
      for (final (icon, name) in [(LucideIcons.badgePercent, 'rewards'), (LucideIcons.goal, 'goals')]) {
        final list = find.byType(Scrollable).hitTestable().last;
        for (var i = 0; i < 4; i++) {
          await tester.fling(list, const Offset(0, 500), 3000);
          await tester.pumpAndSettle();
        }
        await tester.dragUntilVisible(find.byIcon(icon).hitTestable(), list, const Offset(0, -100));
        await tester.pumpAndSettle();
        await tester.tap(find.byIcon(icon).hitTestable());
        await tester.pumpAndSettle();
        await look('card-$name');
        await tester.tap(find.byIcon(LucideIcons.settings2));
        await tester.pumpAndSettle();
        await look('card-$name-form');
        await close();
        await close();
      }
    });
  }

  for (final (language, scale) in [('hi', 1.5), ('de', 3.1), ('es', 1.5), ('fr', 1.5)]) {
    testWidgets('fits splitting on a small phone with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      await _home(tester, FakeServer(), size: const Size(320, 568));
      Future<void> look(String name) async {
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 3; i++) {
          await tester.fling(find.byType(Scrollable).hitTestable().last, const Offset(0, -500), 2000);
          await tester.pumpAndSettle();
        }
        await _shoot(tester, 'small-$name-end-$language');
      }

      Future<void> open(Widget page) async {
        tester.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => page));
        await tester.pumpAndSettle();
      }

      await open(const SplitGroupPage(FakeServer.trip, name: 'Goa trip'));
      await look('split-group');
      await open(const SplitPeoplePage(FakeServer.trip, name: 'Goa trip'));
      await look('split-people');
      await open(const SplitFriendPage('u2', name: 'Ravi Rao'));
      await look('split-friend');
      await open(const SplitForm(groupId: FakeServer.trip));
      await look('split-form');
      await open(
        const SettleWithFriend(
          FakeServer.trip,
          friend: SplitFriend(key: 'u2', name: 'Ravi Rao', userId: 'u2'),
        ),
      );
      await look('settle-up');
      await open(const GroupForm());
      await look('group-form');
      await open(const SplitGroupPage(FakeServer.trip, name: 'Goa trip'));
      final payment = find.widgetWithText(SharedRow, 'Scooter for two days');
      await tester.dragUntilVisible(payment, find.byType(ListView).hitTestable().last, const Offset(0, -100));
      await tester.ensureVisible(payment);
      await tester.pumpAndSettle();
      await tester.tap(payment);
      await tester.pumpAndSettle();
      await look('shared-entry');
    });
  }

  for (final (language, scale) in [('en', 2.0), ('hi', 1.5), ('de', 2.0), ('fr', 2.0)]) {
    testWidgets('fits people and the handover on a small phone with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      final server = FakeServer()
        ..hasFamily = true
        ..waiting();
      await _home(tester, server, size: const Size(320, 568));
      Future<void> look(String name, Widget page) async {
        tester.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => page));
        await tester.pumpAndSettle();
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 8; i++) {
          await tester.fling(find.byType(ListView).hitTestable().last, const Offset(0, -400), 800);
          await tester.pumpAndSettle();
          if (i == 1) await _shoot(tester, 'small-$name-middle-$language');
        }
        await _shoot(tester, 'small-$name-end-$language');
      }

      await look('people', const PeoplePage());
      await look('connect', const ConnectForm());
      await look('family-form', const FamilyForm());
      final family = Space(id: FakeServer.family, name: 'Rao family', kind: SpaceKind.family, role: SpaceRole.owner);
      await look('family-invite', InvitePage(family));
      await look('handover', const HandoverPage());
      await _toTop(tester);
      final preview = find.byIcon(LucideIcons.eye);
      await tester.dragUntilVisible(preview, find.byType(ListView).hitTestable().last, const Offset(0, -100));
      await tester.ensureVisible(preview);
      await tester.pumpAndSettle();
      await tester.tap(preview);
      await tester.pumpAndSettle();
      expect(find.byType(HandoverReader), findsOneWidget);
      await _shoot(tester, 'small-handover-reader-$language');
      await look('handover-note', const HandoverNoteForm());
    });
  }

  for (final (language, scale) in [('hi', 1.5), ('de', 2.0), ('es', 3.1), ('fr', 1.5)]) {
    testWidgets('fits reports, dashboards and the bank check with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      final server = FakeServer()..hasFamily = true;
      server.insights.dashboards = [
        {
          ...jsonDecode(jsonEncode(exampleDashboard('House'))) as Map<String, Object?>,
          'id': FakeServer.trip,
          'version': 1,
        },
      ];
      await _home(tester, server, size: const Size(320, 568));
      Future<void> look(String name, Widget page) async {
        tester.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => page));
        await tester.pumpAndSettle();
        expect(find.byType(Problem), findsNothing);
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 8; i++) {
          await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -400));
          await tester.pumpAndSettle();
          if (i == 1) await _shoot(tester, 'small-$name-$language-2');
        }
      }

      await look('reports', const ReportsPage());
      await look('bank-check', const BankCheckPage());
      await look('dashboards', const DashboardsPage());
      await _toTop(tester);
      await tester.tap(find.byIcon(LucideIcons.pencil));
      await tester.pumpAndSettle();
      await _shoot(tester, 'small-dashboard-edit-$language');
      final card = newCard(group: CardGroup.weekday, split: CardSplit.category, look: CardLook.table);
      await look(
        'card-form',
        CardForm(card: card, scope: const (period: DashboardPeriod.lastFy, spaceId: null, categories: [])),
      );
      await _toTop(tester);
      final more = find.ancestor(of: find.byIcon(LucideIcons.chevronDown), matching: find.bySubtype<TextButton>());
      await _scrollTo(tester, more);
      await tester.ensureVisible(more);
      await tester.pumpAndSettle();
      await tester.tap(more);
      await tester.pumpAndSettle();
      for (var i = 0; i < 8; i++) {
        await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -400));
        await tester.pumpAndSettle();
      }
      await _shoot(tester, 'small-card-filters-$language');
    });
  }

  testWidgets('adds, changes, hides and deletes categories, and puts tags in order', (tester) async {
    final server = FakeServer();
    server.sorting.categories.add(FakeSorting.category('Other spending', 'expense', isFallback: true));
    await _home(tester, server);
    await _openSection(tester, 'Categories');
    await _tap(tester, 'Add category');
    await _press(tester, 'Add category');
    expect(find.text('Enter a name.'), findsOneWidget);
    await tester.enterText(_field('name'), 'Pets');
    await tester.tap(find.bySemanticsLabel('Pets').last);
    await tester.pumpAndSettle();
    await _shoot(tester, 'category-form');
    await _press(tester, 'Add category');
    expect(server.sent('POST', '/api/spaces/${FakeServer.space}/categories'), {
      'kind': 'expense',
      'name': 'Pets',
      'icon': 'paw',
    });

    await _tap(tester, 'Pets');
    await _scrollTo(tester, find.text('Hide'));
    await _tap(tester, 'Hide');
    expect(server.sent('PATCH', '/api/spaces/${FakeServer.space}/categories/Pets'), {'hidden': true});
    expect(find.text('Hidden'), findsOneWidget);
    await _shoot(tester, 'categories');
    await _tap(tester, 'Pets');
    await _scrollTo(tester, find.text('Show again'));
    await _tap(tester, 'Delete');
    expect(find.text('Pets'), findsNothing);

    await _tap(tester, 'Other spending');
    await _scrollTo(tester, find.textContaining('it always stays'));
    expect(find.text('Hide'), findsNothing);
    await tester.tap(find.byType(CloseButton));
    await tester.pumpAndSettle();

    await _scrollTo(tester, find.text('Party'));
    await _tap(tester, 'Party');
    await tester.enterText(_field('name'), 'Birthday');
    await _tap(tester, 'Save name');
    expect(server.sent('PATCH', '/api/tags/g1'), {'name': 'Birthday'});
    await _tap(tester, 'Birthday');
    await _shoot(tester, 'tag');
    await _tap(tester, 'See its transactions');
    expect(server.asked('/api/transactions'), containsPair('tag', 'Birthday'));
    expect(find.byType(CategoriesPage), findsNothing);
  });

  testWidgets('saves a standard category by its English name in every language', (tester) async {
    tester.platformDispatcher.localesTestValue = [const Locale('de')];
    addTearDown(tester.platformDispatcher.clearAllTestValues);
    final server = FakeServer();
    await _home(tester, server);
    tester
        .state<NavigatorState>(find.byType(Navigator).first)
        .push(MaterialPageRoute<void>(builder: (_) => const CategoriesPage()));
    await tester.pumpAndSettle();
    await _tap(tester, 'Lebensmittel');
    expect(tester.widget<EditableText>(_field('name')).controller.text, 'Lebensmittel');
    await tester.enterText(_field('name'), 'lebensmittel ');
    await _tap(tester, 'Speichern');
    expect(server.sent('PATCH', '/api/spaces/${FakeServer.space}/categories/Groceries'), {
      'name': 'Groceries',
      'icon': 'basket',
    });
  });

  testWidgets('adds a rule, and sorts older transactions by it once they agree', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Rules');
    expect(find.text('Sort it once, never again'), findsOneWidget);
    await _tap(tester, 'Add rule');
    await tester.enterText(_field('text'), 'Kumar Stores');
    await _press(tester, 'Add rule');
    expect(find.text('Choose a category.'), findsOneWidget);
    await _tap(tester, 'Choose a category');
    await _tap(tester, 'Groceries');
    await tester.enterText(_field('rename'), 'Vegetables');
    await _shoot(tester, 'rule-form');
    await _press(tester, 'Add rule');
    expect(server.sent('POST', '/api/rules'), {
      'spaceId': FakeServer.space,
      'kind': 'expense',
      'text': 'Kumar Stores',
      'category': 'Groceries',
      'rename': 'Vegetables',
    });
    expect(find.text('Goes into Groceries, and is called Vegetables'), findsOneWidget);

    await _tap(tester, 'Sort older ones');
    expect(find.text('Change 3 older transactions to Groceries?'), findsOneWidget);
    await _tap(tester, 'Cancel');
    expect(server.sent('POST', '/api/rules/Kumar%20Stores/apply'), {'trial': true});
    await _tap(tester, 'Sort older ones');
    await _tap(tester, 'Sort older ones');
    expect(server.sent('POST', '/api/rules/Kumar%20Stores/apply'), {'trial': false});
    expect(find.text('Changed 3 older transactions.'), findsOneWidget);
    await _shoot(tester, 'rules');
    await _tap(tester, 'Sort older ones');
    expect(find.text('Everything older is already sorted like this.'), findsOneWidget);
    await _tap(tester, 'Delete');
    expect(find.text('Sort it once, never again'), findsOneWidget);
  });

  testWidgets('makes a key for a phone, and says how to use it', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Bank messages');
    await _shoot(tester, 'messages');
    await _tap(tester, 'Add phone');
    await _tap(tester, 'Continue');
    expect(server.sent('POST', '/api/message-keys'), {'name': 'My phone'});
    expect(find.textContaining('MacroDroid'), findsOneWidget, reason: 'the tests run as Android');
    expect(find.text('Bearer made-up-token'), findsOneWidget);
    await _tap(tester, 'iPhone');
    expect(find.textContaining('Open Shortcuts'), findsOneWidget);
    await _shoot(tester, 'message-steps');
    await _tap(tester, 'Done');
    expect(find.text('No message yet'), findsOneWidget);
    await _tap(tester, 'Remove');
    await _tap(tester, 'Remove');
    expect(server.sorting.phones, isEmpty);
    expect(find.text('No phone yet'), findsOneWidget);
  });

  for (final (language, scale) in [('hi', 1.5), ('de', 2.0), ('es', 3.1), ('fr', 1.5)]) {
    testWidgets('fits what is to check, files and statements with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      final server = FakeServer();
      server.files
        ..waiting()
        ..kept();
      server.sorting
        ..rules = [FakeSorting.rule('Kumar Stores', 'Groceries', rename: 'Vegetables')]
        ..phones = [
          {'id': 'k1', 'name': 'My phone', 'createdAt': '2026-12-31T06:30:00.000Z', 'lastUsedAt': null},
        ];
      server.outside
        ..mailed = [
          FakeOutside.statement(status: 'held', doubts: ['account', 'differs']),
        ]
        ..brokers = [FakeOutside.broker('b1', 'groww')];
      await _home(tester, server, size: const Size(320, 568));
      for (final (name, page) in [
        ('review', const ReviewPage()),
        ('statements', const StatementsPage()),
        ('import', const ImportPage()),
        ('investment-files', const InvestmentFilesPage()),
        ('brokers', const BrokersPage()),
        ('gmail', const GmailPage()),
        ('categories', const CategoriesPage()),
        ('category-form', const CategoryForm(spaceId: FakeServer.space, kind: CategoryKind.expense)),
        ('rules', const RulesPage()),
        ('messages', const MessagesPage()),
      ]) {
        tester.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => page));
        await tester.pumpAndSettle();
        expect(find.byType(Problem), findsNothing);
        await _shoot(tester, 'small-$name-$language');
        for (var i = 0; i < 12; i++) {
          await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -400));
          await tester.pumpAndSettle();
          if (i == 1) await _shoot(tester, 'small-$name-$language-2');
        }
      }
    });
  }

  for (final language in ['en', 'hi', 'de']) {
    testWidgets('fits the largest text of an iPhone in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = 3.1;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      await _home(tester, FakeServer());
      await _shoot(tester, 'largest-today-$language');
      await tester.tap(find.byIcon(LucideIcons.arrowLeftRight).last);
      await tester.pumpAndSettle();
      await _shoot(tester, 'largest-list-$language');
      await tester.tap(find.byIcon(LucideIcons.landmark).last);
      await tester.pumpAndSettle();
      await _shoot(tester, 'largest-accounts-$language');
      await tester.tap(find.byIcon(LucideIcons.plus).last);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(MoneyInput).first, '1234567.89');
      await tester.pumpAndSettle();
      final amount = tester.state<EditableTextState>(
        find.descendant(of: find.byType(MoneyInput).first, matching: find.byType(EditableText)),
      );
      expect(amount.renderEditable.maxScrollExtent, 0, reason: 'every digit is in sight');
      await _shoot(tester, 'largest-add-$language');
    });
  }

  testWidgets('changes the profile, with a picture and a country', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Profile');
    await _shoot(tester, 'profile');
    await tester.runAsync(() async {
      await tester.tap(find.text('Add a picture'));
      await Future<void>.delayed(const Duration(milliseconds: 300));
    });
    await tester.pumpAndSettle();
    final image = await tester.runAsync(() => decodeImageFromList(Uint8List.fromList(server.picture!)));
    expect((image!.width, image.height), (256, 256));
    await _tap(tester, 'Remove');
    expect(server.picture, isNull);

    await tester.enterText(_field('name'), 'Asha R. Rao');
    await _tap(tester, 'India');
    await tester.enterText(find.byType(TextField).last, 'germ');
    await tester.pumpAndSettle();
    await _tap(tester, 'Germany');
    await _scrollTo(tester, find.text('Indian rupees'));
    await _tap(tester, 'Indian rupees');
    // The yen has no daily rate, so nothing could be shown in it.
    expect(find.textContaining('JPY'), findsNothing);
    await tester.tap(find.textContaining('(USD)'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Save changes');
    expect(server.sent('PUT', '/api/me/profile'), {'name': 'Asha R. Rao', 'country': 'DE', 'currency': 'USD'});
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.byType(OwnAvatar));
    await tester.pumpAndSettle();
    expect(find.text('Asha R. Rao'), findsOneWidget);
  });

  testWidgets('changes the password, logs out others, and turns two-factor codes on and off', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'Login and security');
    expect(find.text('Also logged in on 2 other devices.'), findsOneWidget);
    await _shoot(tester, 'login');
    await _tap(tester, 'Log out others');
    expect(find.text('Logged in on this device only.'), findsOneWidget);

    await _tap(tester, 'Change password');
    await tester.enterText(_field('current'), 'wrong');
    await tester.enterText(_field('new'), 'another-password');
    await _tap(tester, 'Save changes');
    expect(find.text('That password is not right.'), findsOneWidget);
    await _shoot(tester, 'password');
    await tester.enterText(_field('current'), 'right-password');
    await _tap(tester, 'Save changes');
    expect(server.sent('POST', '/api/auth/change-password')['revokeOtherSessions'], true);
    expect(find.text('Password changed. Other devices were logged out.'), findsOneWidget);
    ScaffoldMessenger.of(tester.element(find.text('Two-factor codes'))).clearSnackBars();
    await tester.pumpAndSettle();

    await _tap(tester, 'Turn on');
    await tester.enterText(_field('password'), 'another-password');
    await _tap(tester, 'Continue');
    await _tap(tester, 'Open my authenticator app');
    expect(server.phone.links.single.scheme, 'otpauth');
    expect(find.text('MADE UPSE CRET'), findsOneWidget);
    await _shoot(tester, 'two-factor');
    await tester.enterText(find.byKey(const Key('code')), '000000');
    await _press(tester, 'Turn on');
    expect(find.text('That code is not right. Check that it is the newest one.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('code')), '123 456');
    await _press(tester, 'Turn on');
    expect(find.text('made-up-1\nmade-up-2'), findsOneWidget);
    await _shoot(tester, 'backup-codes');
    await _tap(tester, 'I saved them');
    expect(find.text('On'), findsOneWidget);

    await _tap(tester, 'New backup codes');
    await tester.enterText(_field('password'), 'another-password');
    await _tap(tester, 'Make new codes');
    expect(find.text('newer-1\nnewer-2'), findsOneWidget);
    await _tap(tester, 'I saved them');
    await _tap(tester, 'Turn off');
    await _press(tester, 'Turn off');
    expect(find.text('Enter your password.'), findsOneWidget);
    await tester.enterText(_field('password'), 'another-password');
    await _press(tester, 'Turn off');
    expect(find.text('Off'), findsOneWidget);

    await _scrollTo(tester, find.text('Laptop'));
    await _tap(tester, 'Remove');
    await tester.enterText(_field('password'), 'another-password');
    await _press(tester, 'Remove');
    expect(server.person.passkeys, isEmpty);
    expect(find.text('Laptop'), findsNothing);
  });

  testWidgets('shows notifications, opens what they are about, and changes what someone is told', (tester) async {
    final server = FakeServer();
    server.person.notifications = [
      FakePerson.notification('n1', 'bills', 'Rent is due tomorrow', body: '1 payment needs you', link: '/bills'),
      FakePerson.notification('n2', 'security', 'New login', link: '/settings'),
      for (var i = 3; i <= 24; i++) FakePerson.notification('n$i', 'people', 'Ravi joined $i'),
      FakePerson.notification('n25', 'backup', 'Backup failed', link: '/admin/status'),
    ];
    await _home(tester, server);
    expect(find.bySemanticsLabel(RegExp('25 unread')), findsOneWidget);
    await _openSection(tester, 'Notifications');
    await _shoot(tester, 'notifications');
    await _tap(tester, 'Rent is due tomorrow');
    expect(find.byType(BillsPage), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(server.person.notifications.first['read'], true);
    await tester.tap(find.byTooltip('Mark unread'));
    await tester.pumpAndSettle();
    expect(server.person.notifications.first['read'], false);
    await _scrollTo(tester, find.text('Load more'));
    await _tap(tester, 'Load more');
    await _scrollTo(tester, find.text('Backup failed'));
    // A page that only the website has.
    await _tap(tester, 'Backup failed');
    expect(server.phone.links.single.path, '/admin/status');
    await _toTop(tester);
    await _tap(tester, 'Mark all as read');
    await _tap(tester, 'Unread');
    expect(find.text('You are up to date'), findsOneWidget);

    await tester.tap(find.byTooltip('What you are told'));
    await tester.pumpAndSettle();
    await _shoot(tester, 'notification-settings');
    await _tap(tester, 'AI assistants');
    expect(server.sent('PUT', '/api/notifications/muted'), {
      'muted': ['approvals'],
    });
    await _scrollTo(tester, find.textContaining('Use this device'));
    await tester.tap(find.textContaining('Use this device'));
    await tester.pumpAndSettle();
    expect(server.person.reminders['timezone'], 'Europe/Berlin');
    await _scrollTo(tester, find.text('Show amounts in emails'));
    await _tap(tester, 'Also by email');
    await _tap(tester, 'Show amounts in emails');
    expect(server.person.reminders, {'timezone': 'Europe/Berlin', 'hour': 8, 'email': true, 'showAmounts': true});
  });

  testWidgets('shows who changed what, and finds it again', (tester) async {
    final server = FakeServer();
    server.person.history = [
      FakePerson.line(
        200,
        'transaction.update',
        name: 'Blinkit',
        changes: [
          {'field': 'amount', 'from': -90000, 'to': -95000, 'currency': null},
          {'field': 'category', 'from': 'Groceries', 'to': null, 'currency': null},
          {
            'field': 'tags',
            'from': <String>[],
            'to': ['Party', 'Home'],
            'currency': null,
          },
          {'field': 'date', 'from': '2026-12-30', 'to': '2026-12-31', 'currency': null},
          {'field': 'earn', 'from': 1, 'to': 2, 'currency': null},
        ],
      ),
      FakePerson.line(199, 'transaction.add', name: 'Milk', via: 'ai'),
      FakePerson.line(198, 'something.new'),
      for (var i = 197; i > 100; i--) FakePerson.line(i, 'budget.set', name: 'All spending'),
    ];
    await _home(tester, server);
    await _openSection(tester, 'History');
    expect(find.text('100 changes'), findsOneWidget);
    expect(find.textContaining('Changed a transaction · Blinkit'), findsOneWidget);
    expect(find.textContaining('₹950'), findsOneWidget);
    expect(find.textContaining('Party, Home'), findsOneWidget);
    expect(find.text('Changed something'), findsOneWidget);
    await _shoot(tester, 'history');
    // More lines come while someone scrolls.
    await tester.drag(find.byType(HistoryList), const Offset(0, -6000));
    await tester.pumpAndSettle();
    expect(server.asked('/api/history')['before'], '151');

    await tester.ensureVisible(find.text('By AI assistants'));
    await tester.pumpAndSettle();
    await _tap(tester, 'By AI assistants');
    expect(find.text('1 change'), findsOneWidget);
    await tester.ensureVisible(find.text('Clear all'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Clear all');
    // The words of the app, which the server does not know.
    await tester.enterText(find.byType(TextField), 'set a bud');
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    expect(server.asked('/api/history')['searchActions'], 'budget.set');
    expect(find.text('97 changes'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'nothing like it');
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    expect(find.text('Nothing found'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _tap(tester, 'Transactions');
    await _tap(tester, 'Blinkit');
    await _scrollTo(tester, find.text('History'));
    await _tap(tester, 'History');
    expect(server.asked('/api/history')['subject'], 't1');
  });

  testWidgets('connects an assistant, and approves only what was shown', (tester) async {
    final server = FakeServer();
    server.person.requests = [
      FakePerson.request('r1', 'Add 7 transactions', changes: 7),
      FakePerson.request('r2', 'Change a category', changes: 1),
    ];
    await _home(tester, server);
    await _openSection(tester, 'AI assistants');
    await _shoot(tester, 'assistants');
    expect(find.textContaining('Milk 7'), findsNothing);
    await _tap(tester, 'Show all 7 first');
    expect(find.textContaining('Milk 7'), findsOneWidget);
    await tester.tap(find.text('Approve').first);
    await tester.pumpAndSettle();
    expect(server.log, contains('POST /api/assistants/requests/r1/decide'));
    await _tap(tester, 'Turn down');
    expect(server.sent('POST', '/api/assistants/requests/r2/decide'), {'approve': false});
    expect(find.text('Nothing is waiting'), findsOneWidget);
    await _scrollTo(tester, find.text('Undo'));
    await _tap(tester, 'Undo');
    expect(find.text('Undone'), findsOneWidget);

    await _toTop(tester);
    await tester.tap(find.byTooltip('Connect an assistant'));
    await tester.pumpAndSettle();
    await _tap(tester, 'Ask before every change');
    await _shoot(tester, 'assistant-form');
    await _tap(tester, 'Create connection');
    expect(server.sent('POST', '/api/assistants'), {
      'name': 'Claude',
      'access': 'propose',
      'spaceIds': [FakeServer.space],
    });
    expect(find.text('Bearer made-up-token'), findsOneWidget);
    // Claude could not reach an address at home.
    expect(find.textContaining('needs a public https address'), findsOneWidget);
    await _shoot(tester, 'assistant-made');
    await _tap(tester, 'Done');
    await _scrollTo(tester, find.text('Disconnect'));
    await _tap(tester, 'Disconnect');
    await _tap(tester, 'Disconnect');
    expect(server.person.assistants, isEmpty);
  });

  testWidgets('makes and removes an API key, and hands on the own data', (tester) async {
    final server = FakeServer();
    await _home(tester, server);
    await _openSection(tester, 'API keys');
    await _press(tester, 'New key');
    await _tap(tester, 'Create key');
    expect(find.text('Enter a name.'), findsOneWidget);
    await tester.enterText(_field('name'), 'Home Assistant');
    await _tap(tester, 'Read, and change transactions');
    await _tap(tester, 'Private');
    await _tap(tester, 'Create key');
    expect(find.text('Choose at least one space.'), findsOneWidget);
    await _tap(tester, 'Private');
    await _shoot(tester, 'api-key-form');
    await _tap(tester, 'Create key');
    expect(find.text('made-up-key'), findsOneWidget);
    await _tap(tester, 'Done');
    expect(find.textContaining('Sees Private. Not used yet.'), findsOneWidget);
    await _shoot(tester, 'api-keys');
    await _tap(tester, 'Remove');
    await _tap(tester, 'Remove');
    expect(server.person.keys, isEmpty);
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _openSection(tester, 'Your data');
    await _tap(tester, 'Download');
    expect(server.phone.shared.single.name, startsWith('richebutler-'));
    await tester.tap(find.text('Download').first);
    await tester.pumpAndSettle();
    // Byte for byte, or letters beyond English would break.
    expect(utf8.decode(server.phone.shared.last.bytes), contains('₹'));
    await _shoot(tester, 'data');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await _openSection(tester, 'About');
    await _tap(tester, 'What is new');
    expect(server.phone.links.single.path, endsWith('/releases/tag/v0.3.12'));
    await _shoot(tester, 'about');
  });

  for (final (language, scale) in [('hi', 1.5), ('de', 2.0), ('es', 3.1), ('fr', 1.5)]) {
    testWidgets('fits what is about the person with large text in $language', (tester) async {
      tester.platformDispatcher.localesTestValue = [Locale(language)];
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearAllTestValues);
      final server = FakeServer()..hasFamily = true;
      server.person
        ..notifications = [FakePerson.notification('n1', 'people', 'Ravi joined Rao family', link: '/people')]
        ..requests = [FakePerson.request('r1', 'Add 7 transactions', changes: 7)]
        ..history = [
          FakePerson.line(
            1,
            'bill.update',
            name: 'Netflix',
            changes: [
              {'field': 'remindDaysBefore', 'from': 1, 'to': 3, 'currency': null},
              {'field': 'maturityValue', 'from': 12345678900, 'to': 22345678900, 'currency': null},
            ],
          ),
        ];
      await _home(tester, server);
      final pages = <Widget>[
        const ProfilePage(),
        const LoginPage(),
        const PasswordForm(),
        const NotificationsPage(),
        const NotificationSettingsPage(),
        const HistoryPage(),
        const AssistantsPage(),
        const ConnectAssistantForm(),
        const ApiKeysPage(),
        const ApiKeyForm(),
        const DataPage(),
        const AboutPage(),
      ];
      for (final page in pages) {
        final navigator = Navigator.of(tester.element(find.byType(Scaffold).first))
          ..push(MaterialPageRoute<void>(builder: (_) => page));
        await tester.pumpAndSettle();
        await _shoot(tester, 'large-$language-${page.runtimeType}');
        // Down to the end, or what is below the screen would not be drawn.
        await tester.drag(find.byType(Scrollable).hitTestable().last, const Offset(0, -3000), warnIfMissed: false);
        await tester.pumpAndSettle();
        navigator.pop();
        await tester.pumpAndSettle();
      }
    });
  }

  testWidgets('says what the server said in the language of the app', (tester) async {
    tester.platformDispatcher.localesTestValue = const [Locale('de')];
    addTearDown(tester.platformDispatcher.clearLocalesTestValue);
    final server = FakeServer();
    server.person.history = [FakePerson.line(1, 'budget.set', name: 'Groceries')];
    await _home(tester, server);
    await _openSection(tester, 'Verlauf');
    expect(find.textContaining('Budget festgelegt'), findsOneWidget);
    await _shoot(tester, 'history-de');
  });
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
      child: richeButler(
        look: look,
        overrides: [
          httpProvider.overrideWithValue(server.client),
          phoneFilesProvider.overrideWithValue(server.phone),
          fileReaderProvider.overrideWith((_, _) => server.imports.reader),
          openLinkProvider.overrideWithValue((address) async {
            server.phone.links.add(address);
            return true;
          }),
          timezoneProvider.overrideWith((_) => 'Europe/Berlin'),
          logInAtBrokerProvider.overrideWithValue((_, page, state) async => server.phone.logIn(page, state)),
        ],
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, String text) async {
  await tester.tap(find.text(text).hitTestable().last);
  await tester.pumpAndSettle();
}

/// The button of a form, whose title can say the same.
Future<void> _press(WidgetTester tester, String text) async {
  await tester.tap(find.widgetWithText(FilledButton, text).hitTestable());
  await tester.pumpAndSettle();
}

/// A field by its key, because its name stands above it.
Finder _field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));

Future<void> _scrollTo(WidgetTester tester, Finder finder) async {
  await tester.dragUntilVisible(finder, find.byType(ListView).hitTestable().last, const Offset(0, -200));
  await tester.pumpAndSettle();
}

/// The server is asked a moment after someone stops typing.
Future<void> _pause(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 500));
  await tester.pumpAndSettle();
}

Future<void> _toTop(WidgetTester tester) async {
  for (var i = 0; i < 4; i++) {
    await tester.fling(find.byType(ListView).hitTestable().last, const Offset(0, 800), 4000);
    await tester.pumpAndSettle();
  }
}

/// Opens a page from the menu behind the picture, or from the settings behind that.
Future<void> _openSection(WidgetTester tester, String name) async {
  // The way back from one of its pages leads to the settings.
  if (find.byType(SettingsPage).evaluate().isNotEmpty) await tester.pageBack();
  await tester.pumpAndSettle();
  await tester.tap(find.byType(OwnAvatar));
  await tester.pumpAndSettle();
  await _openRow(tester, find.widgetWithText(MenuRow, name));
}

/// The row can be inside a group that is closed, and only one is open at a time.
Future<void> _openRow(WidgetTester tester, Finder row) async {
  Future<bool> unfold(Type place) async {
    final groups = find.descendant(of: find.byType(place), matching: find.byType(FoldingGroups));
    for (final group in tester.widget<FoldingGroups>(groups).groups) {
      if (row.evaluate().isNotEmpty) return true;
      if (tester.widget<FoldingGroups>(groups).open == group.label) continue;
      final heading = find.descendant(of: groups, matching: find.widgetWithText(MenuRow, group.label)).first;
      await tester.ensureVisible(heading);
      await tester.pumpAndSettle();
      await tester.tap(heading);
      await tester.pumpAndSettle();
    }
    return row.evaluate().isNotEmpty;
  }

  if (!await unfold(MenuSheet)) {
    await _openSettings(tester);
    expect(await unfold(SettingsPage), isTrue);
  }
  await tester.ensureVisible(row.last);
  await tester.pumpAndSettle();
  await tester.tap(row.last);
  await tester.pumpAndSettle();
}

/// From the menu, which is open.
Future<void> _openSettings(WidgetTester tester) async {
  final row = find.descendant(of: find.byType(MenuSheet), matching: find.widgetWithIcon(MenuRow, LucideIcons.settings));
  await tester.dragUntilVisible(row, find.byType(MenuSheet), const Offset(0, -150));
  await tester.ensureVisible(row);
  await tester.pumpAndSettle();
  await tester.tap(row);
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

/// The cards of a saved dashboard, as someone reads them.
List<Map<String, Object?>> inOrderOf(Map<String, Object?> dashboard) =>
    (dashboard['cards']! as List).cast<Map<String, Object?>>().toList()..sort((a, b) {
      final row = (a['y']! as int) - (b['y']! as int);
      return row == 0 ? (a['x']! as int) - (b['x']! as int) : row;
    });
