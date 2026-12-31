import 'dart:io';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/app.dart';
import 'package:richebutler/pages/home_page.dart';
import 'package:richebutler/widgets/choice_tile.dart';

/// The way through the app with a real server and nothing replaced. Start one first, with its made-up data:
///
///     npm run dev
///     npm run dev:seed
///     cd apps/mobile && flutter test integration_test -d <device>
///
/// Only for a development server, because it adds, changes and deletes a transaction there.
const _server = String.fromEnvironment('SERVER', defaultValue: 'http://localhost:5180');
const _email = String.fromEnvironment('EMAIL', defaultValue: 'asha@example.test');
const _password = String.fromEnvironment('PASSWORD', defaultValue: 'dev-only-password');

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('signs in, lists, adds, changes and deletes', (tester) async {
    // Without a device there is no Keychain or Keystore.
    if (Platform.environment.containsKey('FLUTTER_TEST')) FlutterSecureStorage.setMockInitialValues({});
    await const FlutterSecureStorage().deleteAll();
    final name = 'Test ${DateTime.now().millisecondsSinceEpoch}';

    await tester.pumpWidget(richeButler());
    await _until(tester, find.text('Connect to your server'));
    await tester.enterText(find.byType(TextField), _server);
    await _tap(tester, find.text('Continue'));
    await _until(tester, find.text('Password'));
    expect(find.textContaining('not encrypted'), _server.startsWith('http:') ? findsOneWidget : findsNothing);
    await tester.enterText(find.byType(TextField).first, _email);
    await tester.enterText(find.byType(TextField).last, _password);
    await _tap(tester, find.widgetWithText(FilledButton, 'Sign in'));
    await _until(tester, find.byType(HomePage));
    await _until(tester, find.text('Net worth'));

    // Opened again, the session is still there.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(richeButler());
    await _until(tester, find.text('Net worth'));

    await _tap(tester, find.text('Accounts'));
    await _until(tester, find.textContaining('₹').hitTestable());
    await _tap(tester, find.text('Transactions'));
    final list = find.byType(CustomScrollView).hitTestable();
    await _until(tester, find.descendant(of: list, matching: find.byType(InkWell)));
    for (var i = 0; i < 3; i++) {
      await tester.fling(list, const Offset(0, -2000), 6000);
      await tester.pumpAndSettle();
    }
    expect(find.text('Try again'), findsNothing);

    await _tap(tester, find.byTooltip('Add'));
    await _until(tester, find.byKey(const Key('amount')));
    await tester.enterText(find.byKey(const Key('amount')), '450.50');
    await tester.enterText(find.byKey(const Key('description')), name);
    await _closeKeyboard(tester);
    // Waits for the categories, because the tile does nothing before they are there.
    await _until(tester, find.descendant(of: _category, matching: find.byIcon(LucideIcons.chevronDown)));
    await _tap(tester, _category);
    await _tap(tester, find.widgetWithText(ListTile, 'Groceries'));
    await _tap(tester, find.text('Save'));
    await _until(tester, find.byType(HomePage).hitTestable());
    await _tap(tester, find.text('Home'));
    // The latest are at the end of the page.
    await tester.fling(find.byType(ListView).hitTestable().first, const Offset(0, -2000), 6000);
    await tester.pumpAndSettle();
    await _until(tester, find.text(name).hitTestable());
    expect(find.text('−₹450.50'), findsWidgets);

    await _tap(tester, find.text(name));
    await _tap(tester, find.text('Edit'));
    await _until(tester, find.byKey(const Key('amount')));
    await tester.enterText(find.byKey(const Key('amount')), '451');
    await tester.enterText(find.byKey(const Key('description')), '$name b');
    await _tap(tester, find.text('Save changes'));
    await _until(tester, find.text('$name b').hitTestable());

    await _tap(tester, find.text('$name b'));
    await _tap(tester, find.text('Delete'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await _until(tester, find.text('$name b'), isGone: true);

    await _tap(tester, find.text('Menu'));
    await _tap(tester, find.text('Log out'));
    await _until(tester, find.text('Password'));
  });
}

final _category = find.widgetWithText(ChoiceTile, 'Category');

/// A real server takes as long as it takes.
Future<void> _until(WidgetTester tester, Finder finder, {bool isGone = false}) async {
  for (var i = 0; i < 100; i++) {
    await tester.pump(const Duration(milliseconds: 100));
    if (finder.evaluate().isEmpty == isGone) {
      await tester.pumpAndSettle();
      return;
    }
  }
  fail('${isGone ? 'Still there' : 'Not found'} after 10 seconds: $finder');
}

/// It covers what is at the bottom of a real phone.
Future<void> _closeKeyboard(WidgetTester tester) async {
  FocusManager.instance.primaryFocus?.unfocus();
  await tester.pumpAndSettle();
  for (var i = 0; i < 30 && tester.view.viewInsets.bottom > 0; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await _closeKeyboard(tester);
  await _until(tester, finder.hitTestable());
  await tester.tap(finder.hitTestable().last);
  await tester.pumpAndSettle();
}
