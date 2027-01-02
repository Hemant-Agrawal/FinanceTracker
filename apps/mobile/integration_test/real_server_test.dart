import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/api/server_address.dart';
import 'package:richebutler/app.dart';
import 'package:richebutler/pages/home_page.dart';
import 'package:richebutler/pages/menu_sheet.dart';
import 'package:richebutler/pages/settings_page.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/storage_service.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/dashboard_card_view.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/folding_groups.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show EntryType;

import 'dev_server.dart';
import 'locked_statement.dart';

/// The way through the app with a real server and nothing replaced. Start one first, with its made-up data:
///
///     npm run dev
///     npm run dev:seed
///     cd apps/mobile && flutter test integration_test -d <device>
///
/// Only for a development server, because it adds, changes and deletes transactions there, and turns two-factor codes of one login on
/// and off.
const _server = String.fromEnvironment('SERVER', defaultValue: 'http://localhost:5180');

/// Made-up people, see apps/server/dev/settings.ts. Asha owns everything, and Ravi may only look at the family's money.
const _asha = 'asha@example.test';
const _ravi = 'ravi@example.test';
const _password = 'dev-only-password';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  final asha = DevServer(_server);
  final ravi = DevServer(_server);

  setUpAll(() async {
    await asha.signIn(_asha, _password);
    await ravi.signIn(_ravi, _password);
  });

  setUp(() async {
    // Without a device there is no Keychain or Keystore.
    if (Platform.environment.containsKey('FLUTTER_TEST')) FlutterSecureStorage.setMockInitialValues({});
    await const FlutterSecureStorage().deleteAll();
  });

  testWidgets('signs in, lists, adds, changes and deletes', (tester) async {
    final name = _newName();
    await _connect(tester);
    expect(find.textContaining('not encrypted'), _server.startsWith('http:') ? findsOneWidget : findsNothing);
    await _signIn(tester, _asha);
    await _until(tester, find.text('Net worth'));

    // Opened again, the session is still there.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(richeButler());
    await _until(tester, find.text('Net worth'));

    await _tap(tester, find.text('Accounts'));
    await _until(tester, find.textContaining('₹').hitTestable());
    await _openList(tester);
    final list = find.byType(CustomScrollView).hitTestable();
    for (var i = 0; i < 3; i++) {
      await tester.fling(list, const Offset(0, -2000), 6000);
      await tester.pumpAndSettle();
    }
    expect(find.text('Try again'), findsNothing);

    await _add(tester, name: name, amount: '450.50', category: 'Groceries');
    // Searched for on the server, and narrowed down further.
    await tester.enterText(find.byType(TextField).hitTestable(), name);
    await _until(tester, find.byIcon(LucideIcons.x).hitTestable());
    await _until(tester, find.text('−₹450.50').hitTestable());
    await _tap(tester, find.widgetWithText(FilterPill, 'This month').hitTestable());
    await _until(tester, find.text(name).hitTestable());
    await _tap(tester, find.byTooltip('Filters'));
    await _tap(tester, find.widgetWithText(FilterPill, 'Received'));
    await _until(tester, find.text('Show 0 transactions'));
    await _tap(tester, find.widgetWithText(FilterPill, 'Spent'));
    await _until(tester, find.text('Show 1 transaction'));
    await _tap(tester, find.text('Show 1 transaction'));
    await _until(tester, find.text(name).hitTestable());
    await _tap(tester, find.byTooltip('Clear the search'));
    await _tap(tester, find.widgetWithText(FilterPill, 'Spent').hitTestable());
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
    await _delete(tester, '$name b');

    await _logOut(tester);
    await _until(tester, find.text('Password'));
  });

  testWidgets('sets a budget, pays a bill and saves for a goal', (tester) async {
    final name = _newName();
    await _connect(tester);
    await _signIn(tester, _asha);
    await _until(tester, find.text('Net worth'));
    await _openSection(tester, 'Net worth');
    await _until(tester, find.text('You own'));
    await _until(tester, find.text('Over time'));
    await _tap(tester, find.byType(BackButton));
    await _openSection(tester, 'Budgets');
    await _until(tester, find.byTooltip('Add budget'));
    await _tap(tester, find.byTooltip('Add budget'));
    await tester.enterText(find.byType(MoneyInput), '123456');
    await _tap(tester, find.text('Set budget'));
    await _until(tester, find.textContaining('of ₹1,23,456'));
    await _tap(tester, find.text('Everything').hitTestable().first);
    await _tap(tester, find.text('Remove budget'));
    await _until(tester, find.byTooltip('Add budget'));
    expect(find.textContaining('of ₹1,23,456'), findsNothing);
    await _tap(tester, find.byType(BackButton));

    final bill = '$name bill';
    await _openSection(tester, 'Bills and SIPs');
    await _until(tester, find.textContaining('Still to pay'));
    await _tap(tester, find.byTooltip('Add bill, SIP or income'));
    await _until(tester, find.text('Category'));
    await tester.enterText(find.byKey(const Key('amount')), '123');
    await tester.enterText(find.byKey(const Key('name')), bill);
    await _tap(tester, find.widgetWithText(FilledButton, 'Add'));
    await _until(tester, find.byTooltip('Mark $bill as paid'));
    await tester.ensureVisible(find.byTooltip('Mark $bill as paid'));
    await tester.pumpAndSettle();
    await _tap(tester, find.byTooltip('Mark $bill as paid'));
    await _until(tester, find.text('Paid from'));
    await _tap(tester, find.text('Mark as paid'));
    await _until(tester, find.text('Undo'));
    await _tap(tester, find.text('Undo'));
    await _until(tester, find.text('Due today'));
    await tester.ensureVisible(find.text(bill));
    await tester.pumpAndSettle();
    await _tap(tester, find.text(bill));
    await _tap(tester, find.text('Remove'));
    await _until(tester, find.text('Removed $bill.'));
    expect(find.text(bill), findsNothing);
    await _tap(tester, find.byType(BackButton));

    await _openSection(tester, 'Calendar');
    await _until(tester, find.text('Can I afford it?'));
    await _tap(tester, find.text('Can I afford it?'));
    await _until(tester, find.text('Paid from'));
    await tester.enterText(find.byKey(const Key('amount')), '100');
    await _tap(tester, find.text('Check'));
    await _until(tester, find.textContaining('Looked at every day'));
    await tester.tapAt(const Offset(20, 60));
    await tester.pumpAndSettle();
    await _tap(tester, find.byType(CloseButton));
    await _tap(tester, find.byType(BackButton));

    final goal = '$name goal';
    await _openSection(tester, 'Goals');
    await _until(tester, find.byTooltip('Add goal'));
    await _tap(tester, find.byTooltip('Add goal'));
    await tester.enterText(find.byKey(const Key('name')), goal);
    await tester.enterText(find.byKey(const Key('amount')), '5000');
    await _tap(tester, find.text('In a year'));
    await _tap(tester, find.text('Start saving'));
    await _until(tester, find.text('Saved for your goals'));
    await tester.dragUntilVisible(find.text(goal), find.byType(ListView).hitTestable().last, const Offset(0, -200));
    await tester.pumpAndSettle();
    await _tap(tester, find.text(goal));
    await _tap(tester, find.text('Put aside'));
    await tester.enterText(find.byKey(const Key('amount')), '1000');
    await _tap(tester, find.text('Save'));
    await _until(tester, find.text('Put aside by hand'));
    await _tap(tester, find.text('Change'));
    await tester.dragUntilVisible(
      find.text('Delete goal'),
      find.byType(ListView).hitTestable().last,
      const Offset(0, -200),
    );
    await tester.pumpAndSettle();
    await _tap(tester, find.text('Delete goal'));
    await _tap(tester, find.text('Delete'));
    await _until(tester, find.byTooltip('Add goal'));
    expect(find.text(goal), findsNothing);
    await _tap(tester, find.byType(BackButton));
  });

  testWidgets('adds a deposit and a loan, and sees what paying extra saves', (tester) async {
    final name = _newName();
    Future<void> add(String button, String kind, String amount, [Map<String, String> more = const {}]) async {
      await _tap(tester, find.byTooltip(button));
      await _until(tester, find.text('What do you want to add?'));
      await _bring(tester, find.text(kind));
      await _tap(tester, find.text(kind).hitTestable().last);
      await _until(tester, find.byKey(const Key('amount')));
      await tester.enterText(find.byKey(const Key('amount')), amount);
      await tester.enterText(find.byKey(const Key('name')), '$name $kind');
      for (final MapEntry(:key, :value) in more.entries) {
        final field = find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
        await _bring(tester, field);
        await tester.enterText(field, value);
      }
      await _tap(tester, find.byType(FilledButton).hitTestable().last);
      await _until(tester, find.byTooltip(button));
      if (button == 'Add investment') {
        // Each investment is inside of its category. The chart above has the same words, but no button.
        final category = find.widgetWithText(InkWell, kind);
        await _bring(tester, category);
        await _tap(tester, category);
      }
      await _bring(tester, find.text('$name $kind'));
      await _tap(tester, find.text('$name $kind').first);
      await _until(tester, find.text('Change'));
    }

    /// Takes away what is known about it. Its account goes with the made-up data of the server.
    Future<void> remove(String back) async {
      await _tap(tester, find.text('Change'));
      await _bring(tester, find.text('Remove from investments'));
      await _tap(tester, find.text('Remove from investments').last);
      await _tap(tester, find.widgetWithText(TextButton, 'Remove'));
      await _until(tester, find.byTooltip(back));
    }

    await _connect(tester);
    await _signIn(tester, _asha);
    await _until(tester, find.text('Net worth'));
    await _openSection(tester, 'Investments');
    await _until(tester, find.byTooltip('Add investment'));
    await add('Add investment', 'Fixed deposit', '50000', {'rate': '7.1', 'invested': '48000'});
    await _until(tester, find.text('+₹2,000 (+4.2%)'));
    expect(find.text('7.1%'), findsOneWidget);
    await _tap(tester, find.text('Update value'));
    await tester.enterText(find.byKey(const Key('amount')), '51000');
    await _tap(tester, find.text('Save value'));
    await _until(tester, find.text('₹51,000'));
    await remove('Add investment');
    await _tap(tester, find.byType(BackButton));

    await _openSection(tester, 'Loans');
    await _until(tester, find.byTooltip('Add loan'));
    await add('Add loan', 'Personal loan', '200000', {'monthly': '10000', 'rate': '12'});
    await _until(tester, find.text('What if you pay extra?'));
    await _bring(tester, find.text('You would save'));
    await _bring(tester, find.text('EMIs to come'));
    await tester.fling(find.byType(ListView).hitTestable().last, const Offset(0, 3000), 9000);
    await tester.pumpAndSettle();
    await remove('Add loan');
  });

  testWidgets('adds an account, checks it against the bank, and saves its card', (tester) async {
    final name = _newName();
    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _connect(tester);
    await _signIn(tester, _asha);
    await _tap(tester, find.text('Accounts').last);
    await _until(tester, find.text('In all accounts'));
    await _tap(tester, find.text('Add account'));
    await _until(tester, field('name'));
    await tester.enterText(field('name'), name);
    await tester.enterText(field('amount'), '2500.50');
    await _tap(tester, find.widgetWithText(FilledButton, 'Add account').hitTestable().last);
    await _until(tester, find.text('In all accounts'));
    await _bring(tester, find.text(name));
    await _tap(tester, find.text(name));
    await _until(tester, find.text('Check against your bank'));

    await _tap(tester, find.text('Check against your bank'));
    await _until(tester, field('amount'));
    await tester.enterText(field('amount'), '100');
    await _until(tester, find.textContaining('The app has'));
    await _tap(tester, find.byType(CloseButton));

    await _tap(tester, find.text('Add card'));
    await _until(tester, field('number'));
    await tester.enterText(find.byKey(const Key('label')), '$name card');
    // No bank gives this number to anyone.
    await tester.enterText(field('number'), '4111 1111 1111 1111');
    await _tap(tester, find.widgetWithText(FilledButton, 'Save').hitTestable());
    await _until(tester, find.textContaining('$name card'));
    await _tap(tester, find.textContaining('$name card'));
    await _until(tester, find.text('Show all details'));
    await _tap(tester, find.text('Show all details'));
    await _until(tester, find.text('4111\u00a01111\u00a01111\u00a01111'));
    await _bring(tester, find.text('Delete'));
    await _tap(tester, find.text('Delete'));
    await _tap(tester, find.widgetWithText(TextButton, 'Delete'));
    await _until(tester, find.text('Add card'));
    expect(find.textContaining('$name card'), findsNothing);
  });

  testWidgets('takes the rates and a goal of a credit card, and compares it', (tester) async {
    final name = _newName();
    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _connect(tester);
    await _signIn(tester, _asha);
    await _tap(tester, find.text('Accounts').last);
    await _until(tester, find.text('In all accounts'));
    await _tap(tester, find.text('Add account'));
    await _until(tester, field('name'));
    await _tap(tester, find.text('Credit card'));
    await tester.enterText(field('name'), name);
    await _tap(tester, find.widgetWithText(FilledButton, 'Add account').hitTestable().last);
    await _until(tester, find.text('In all accounts'));
    await _bring(tester, find.text(name));
    await _tap(tester, find.text(name));
    await _tap(tester, find.text('Spending, fee and goals'));
    await _tap(tester, find.byTooltip('Set up'));
    await _until(tester, field('fee'));
    await tester.enterText(field('fee'), '999');
    await _bring(tester, find.text('Yearly fee waived'));
    await _tap(tester, find.text('Yearly fee waived'));
    final spend = find.widgetWithText(NumberField, 'Spend, in ₹');
    await _bring(tester, spend);
    await tester.enterText(find.descendant(of: spend, matching: find.byType(EditableText)), '100000');
    await _tap(tester, find.widgetWithText(FilledButton, 'Save').hitTestable());
    await _until(tester, find.textContaining('₹1,00,000 more until'));
    await _tap(tester, find.byType(BackButton));

    await _tap(tester, find.text('Rewards'));
    await _tap(tester, find.text('Add rates'));
    await _until(tester, find.textContaining('gives ₹10 back'));
    await _tap(tester, find.text('Save rates'));
    await _until(tester, find.text('Earned in this statement'));
    await _tap(tester, find.byType(BackButton));
    await _tap(tester, find.byType(BackButton));
    await _tap(tester, find.text('All cards'));
    await _until(tester, find.text('Which card should I use?'));
    await _until(tester, find.textContaining(name));
  });

  testWidgets('splits an expense with a new friend, and notes that they paid it back', (tester) async {
    final friend = _newName();
    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _connect(tester);
    await _signIn(tester, _asha);
    await _openSection(tester, 'Splitting');
    await _until(tester, find.text('New group'));
    await _tap(tester, find.text('Split an expense'));
    await _until(tester, field('amount'));
    await tester.enterText(field('amount'), '900');
    await tester.enterText(field('description'), 'Lunch with $friend');
    await _tap(tester, find.text('Choose a group or friends'));
    await _until(tester, field('friend'));
    await tester.enterText(field('friend'), friend);
    await _tap(tester, find.byTooltip('Add').hitTestable());
    await _tap(tester, find.widgetWithText(FilledButton, 'Done'));
    await _bring(tester, find.text('Pays ₹450').last);
    await _bring(tester, find.text('Choose a category'));
    await _tap(tester, find.text('Choose a category'));
    await _tap(tester, find.text('Groceries').hitTestable().last);
    await _tap(tester, find.text('Save and split'));
    await _until(tester, find.text('New group'));

    await _bring(tester, find.text('Friends'));
    await _tap(tester, find.text('Friends'));
    final row = find.ancestor(of: find.text(friend), matching: find.byType(InkWell)).last;
    await _bring(tester, row);
    await _tap(tester, row);
    await _until(tester, find.text('Lunch with $friend'));
    await _tap(tester, find.text('Settle up').first);
    await _tap(tester, find.text('Note payment'));
    await _until(tester, find.text('All settled'));
  });

  testWidgets('makes a family space with a link to it, and writes down where the papers are', (tester) async {
    final name = _newName();
    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _connect(tester);
    await _signIn(tester, _asha);
    await _openSection(tester, 'People');
    await _tap(tester, find.text('New family space'));
    await tester.enterText(field('name'), name);
    await _tap(tester, find.text('Create space'));
    await _until(tester, find.text('Family and friends'));
    await _bring(tester, find.text(name));
    final family = find.widgetWithText(Section, name);
    await _tap(tester, find.descendant(of: family, matching: find.text('Invite')));
    await _bring(tester, find.text('Make a link'));
    await _tap(tester, find.text('Make a link'));
    await _bring(tester, find.textContaining('/join#'));
    await tester.pageBack();
    await tester.pumpAndSettle();
    // Nobody can leave a family without an owner.
    await _bring(tester, find.descendant(of: family, matching: find.text('Leave')));
    await _tap(tester, find.descendant(of: family, matching: find.text('Leave')));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Leave')));
    await _until(tester, find.descendant(of: family, matching: find.byType(FailureLine)));
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _openSection(tester, 'Family handover');
    await _until(tester, find.text('What they would see'));
    await _bring(tester, find.text('Add something else'));
    await _tap(tester, find.text('Add something else'));
    await tester.enterText(field('name'), 'Locker $name');
    await tester.enterText(field('papers'), 'Blue folder');
    await _tap(tester, find.text('Save'));
    await _bring(tester, find.text('Locker $name'));
    for (var i = 0; i < 20 && find.text('What they would see').hitTestable().evaluate().isEmpty; i++) {
      await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, 300));
      await tester.pumpAndSettle();
    }
    await _tap(tester, find.text('What they would see'));
    await _bring(tester, find.text('Locker $name'));
    await tester.pageBack();
    await tester.pumpAndSettle();
    await _bring(tester, find.text('Locker $name'));
    await _tap(tester, find.text('Locker $name'));
    await _bring(tester, find.text('Delete'));
    await _tap(tester, find.text('Delete'));
    await _until(tester, find.text('Locker $name'), isGone: true);
  });

  testWidgets('shows a report, and makes a dashboard with a note', (tester) async {
    final name = _newName();
    await _connect(tester);
    await _signIn(tester, _asha);
    await _openSection(tester, 'Reports');
    await _bring(tester, find.text('Where it went'));
    await _bring(tester, find.text('Most spent on'));
    await tester.pageBack();
    await tester.pumpAndSettle();
    await _openSection(tester, 'Bank check');
    await _until(tester, find.byType(Section));
    await tester.pageBack();
    await tester.pumpAndSettle();

    await _openSection(tester, 'Custom dashboards');
    await _tap(tester, find.text('Start with an example'));
    await _until(tester, find.byType(DashboardCardView));
    await _tap(tester, find.byTooltip('Edit'));
    await _tap(tester, find.widgetWithText(OutlinedButton, 'Add a card').first);
    await _tap(tester, find.text('A note'));
    await tester.enterText(
      find.descendant(of: find.byKey(const Key('text')), matching: find.byType(EditableText)),
      name,
    );
    await _tap(tester, find.widgetWithText(FilledButton, 'Add a card'));
    await _bring(tester, find.text(name));
    await tester.pageBack();
    await tester.pumpAndSettle();
    // It is saved, and each card got its numbers.
    await _openSection(tester, 'Custom dashboards');
    await _until(tester, find.byType(DashboardCardView));
    await _bring(tester, find.text(name));
    expect(find.byType(Problem), findsNothing);
    while (find.text('Page settings').hitTestable().evaluate().isEmpty) {
      if (find.byTooltip('Edit').evaluate().isNotEmpty) await _tap(tester, find.byTooltip('Edit'));
      await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, 300));
      await tester.pumpAndSettle();
    }
    await _tap(tester, find.text('Page settings'));
    await _tap(tester, find.text('Delete this dashboard'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.byType(TextButton)).last);
    await _until(tester, find.byType(FormPage), isGone: true);
  });

  testWidgets('keeps a PDF with a transaction, and saves the password of a file', (tester) async {
    final name = _newName();
    await _connect(tester, overrides: [phoneFilesProvider.overrideWithValue(const _PhoneWithPdf())]);
    await _signIn(tester, _asha);
    await _openList(tester);
    await _add(tester, name: name, amount: '20', category: 'Groceries');
    await _tap(tester, find.text(name));
    await _bring(tester, find.text('Add a photo or PDF'));
    await _tap(tester, find.text('Add a photo or PDF'));
    await _tap(tester, find.text('Choose a PDF'));
    await _until(tester, find.byTooltip('Delete $_pdfName'));
    await _bring(tester, find.byTooltip('Delete $_pdfName'));
    await _tap(tester, find.text(_pdfName));
    for (var i = 0; i < 50 && _opened.isEmpty; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    expect(_opened, ['%PDF-1.4 made up']);
    await _tap(tester, find.byTooltip('Delete $_pdfName'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await _until(tester, find.byTooltip('Delete $_pdfName'), isGone: true);
    await _tap(tester, find.text('Delete'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await _until(tester, find.text(name), isGone: true);

    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _openSection(tester, 'Statements');
    await _bring(tester, find.widgetWithText(TextButton, 'Add'));
    await _tap(tester, find.widgetWithText(TextButton, 'Add'));
    await tester.enterText(field('label'), name);
    await tester.enterText(field('password'), 'made up $name');
    await _closeKeyboard(tester);
    await _tap(tester, find.text('Save'));
    await _bring(tester, find.text(name));
    final row = find.ancestor(of: find.text(name), matching: find.byType(Row)).first;
    await _tap(tester, find.descendant(of: row, matching: find.text('Show')));
    await _until(tester, find.text('made up $name'));
    await _tap(tester, find.byTooltip('Delete $name'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
    await _until(tester, find.text(name), isGone: true);
  });

  testWidgets('reads a PDF statement with a password, imports it, and takes it back', (tester) async {
    const account = 'HDFC Savings';
    final before = await asha.balanceOf(account);
    await _connect(tester, overrides: [phoneFilesProvider.overrideWithValue(const _PhoneWithPdf())]);
    await _signIn(tester, _asha);
    await _openSection(tester, 'Import a statement');
    await _tap(tester, find.text('Choose file'));
    final password = find.descendant(of: find.byKey(const Key('password')), matching: find.byType(EditableText));
    await _until(tester, password, patience: _toRead);
    await tester.enterText(password, 'made up');
    await _tap(tester, find.widgetWithText(FilledButton, 'Open file'));
    await _until(tester, find.text('Choose the account'), patience: _toRead);
    await _tap(tester, find.text('Choose the account'));
    await _tap(tester, find.text(account));
    await _tap(tester, find.text('Continue'));
    await _until(tester, find.text('4 rows to check.'));
    await _tap(tester, find.text('Import 4 rows'));
    await _until(tester, find.textContaining('Added 4 rows.'));
    await _until(tester, find.text('The original file is kept for you.'));
    // The rows are older than the account, so it starts with less and still has what it had.
    expect(await asha.balanceOf(account), before);
    await _tap(tester, find.text('Undo import'));
    await _until(tester, find.textContaining('Added 4 rows.'), isGone: true);
    expect(await asha.balanceOf(account), before);
  });

  testWidgets('imports the trades of a broker, and takes them back', (tester) async {
    final before = await asha.balanceOf('Mutual funds');
    await _connect(tester, overrides: [phoneFilesProvider.overrideWithValue(const _PhoneWithTrades())]);
    await _signIn(tester, _asha);
    await _openSection(tester, 'Investments');
    await _tap(tester, find.byTooltip('Import investments'));
    await _tap(tester, find.text('Choose file'));
    await _until(tester, find.text('Choose the account'), patience: _toRead);
    await _tap(tester, find.text('Choose the account'));
    await _tap(tester, find.text('Mutual funds'));
    await _until(tester, find.text('Import 1 stock'));
    await _bring(tester, find.text('MADEUP'));
    await _tap(tester, find.text('Import 1 stock'));
    await _until(tester, find.textContaining('Imported 1 stock. 2 trades were added.'));
    await _until(tester, find.text('The original file is kept for you.'));
    await _tap(tester, find.text('Undo import'));
    await _until(tester, find.textContaining('Imported 1 stock.'), isGone: true);
    expect(await asha.balanceOf('Mutual funds'), before);
  });

  testWidgets('says what is wrong with an address or login', (tester) async {
    await tester.pumpWidget(richeButler());
    await _until(tester, find.text('Connect to your server'));
    for (final (typed, answer) in [
      ('not an address', 'Enter an address'),
      ('http://localhost:1', 'No server answers'),
      ('$_server/', 'Password'),
    ]) {
      await tester.enterText(find.byType(TextField), typed);
      await _tap(tester, find.text('Continue'));
      await _until(tester, find.textContaining(answer));
    }
    await _tap(tester, _signInButton);
    expect(find.text('Enter your email.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    await _signIn(tester, _asha, password: 'not-the-password', expected: find.textContaining('is not right'));
    await _tap(tester, find.text('Use another server'));
    await _until(tester, find.text('Connect to your server'));
  });

  testWidgets('puts income and moved money into the right accounts', (tester) async {
    const bank = 'HDFC Savings';
    const card = 'ICICI Credit Card';
    final before = (await asha.balanceOf(bank), await asha.balanceOf(card));
    final (income, move) = (_newName(), '${_newName()} m');
    await _openAs(tester, asha);

    await _add(tester, name: income, amount: '1234.05', kind: 'Received', account: bank, category: 'Salary');
    expect(await asha.balanceOf(bank), before.$1 + 123405);
    await _add(tester, name: move, amount: '1,00,000', kind: 'Moved', account: bank, to: card);
    expect(await asha.balanceOf(bank), before.$1 + 123405 - 10000000);
    expect(await asha.balanceOf(card), before.$2 + 10000000);

    await _openList(tester);
    await _delete(tester, move);
    await _delete(tester, income);
    expect((await asha.balanceOf(bank), await asha.balanceOf(card)), before);
  });

  testWidgets('lets someone who may only look do nothing else', (tester) async {
    await _openAs(tester, ravi);
    await _tap(tester, find.byTooltip('Add'));
    final from = find.widgetWithText(ChoiceTile, 'From');
    await _until(tester, from);
    await _tap(tester, from);
    // Their own cash, and not the account of the family.
    expect(find.widgetWithText(ListTile, 'Cash'), findsOneWidget);
    expect(find.widgetWithText(ListTile, 'SBI Joint'), findsNothing);
    await _tap(tester, find.widgetWithText(ListTile, 'Cash'));
    await _tap(tester, find.byTooltip('Close'));
    await _openList(tester);
    await _tap(tester, _rows.first);
    await _until(tester, find.text('Added by'));
    expect(find.text('Edit'), findsNothing);
    expect(find.text('Delete'), findsNothing);
  });

  testWidgets('adds a category, makes a key that works, and sees both in the history', (tester) async {
    final name = _newName();
    await _openAs(tester, asha);
    await _openSection(tester, 'Categories');
    await _until(tester, find.text('Groceries'));
    await _bring(tester, find.text('Add category'));
    await _tap(tester, find.text('Add category'));
    await tester.enterText(find.byKey(const Key('name')), name);
    await _tap(tester, find.widgetWithText(FilledButton, 'Add category'));
    await _until(tester, find.text('Groceries'));
    await _bring(tester, find.text(name));
    await _tap(tester, find.text(name));
    await _bring(tester, find.text('Delete'));
    await _tap(tester, find.text('Delete'));
    await _until(tester, find.text(name), isGone: true);
    await _tap(tester, find.byType(BackButton));

    await _openSection(tester, 'API keys');
    await _tap(tester, find.byTooltip('New key'));
    await tester.enterText(
      find.descendant(of: find.byKey(const Key('name')), matching: find.byType(EditableText)),
      name,
    );
    await _tap(tester, find.text('Create key'));
    await _until(tester, find.text('Done'));
    final shown = tester
        .widgetList<CopyLine>(find.byType(CopyLine, skipOffstage: false))
        .map((line) => line.value)
        .toList();
    expect(await _statusOf(shown[0]), 200);
    await _tap(tester, find.text('Done'));
    await _bring(tester, find.text(name));
    await _tap(tester, find.bySemanticsLabel('Remove $name'));
    await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Remove')));
    await _until(tester, find.text(name), isGone: true);
    expect(await _statusOf(shown[0]), 401);
    await _tap(tester, find.byType(BackButton));

    await _openSection(tester, 'History');
    await _until(tester, find.textContaining(name));
    expect(find.text('Try again'), findsNothing);
  });

  testWidgets('turns two-factor codes on and off', (tester) async {
    // The server starts a new session when codes are turned on or off, so the one of the other tests is not used here.
    final own = DevServer(_server);
    await own.signIn(_ravi, _password);
    addTearDown(() => ravi.stopTwoFactor(_password).catchError((_) {}));
    Finder field(String key) => find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText));
    await _openAs(tester, own);
    await _openSection(tester, 'Login and security');
    await _bring(tester, find.text('Turn on'));
    await _tap(tester, find.text('Turn on'));
    await tester.enterText(field('password'), _password);
    await _tap(tester, find.text('Continue'));
    await _until(tester, find.byType(CopyLine));
    final secret = tester.widget<CopyLine>(find.byType(CopyLine)).value;
    await tester.enterText(field('code'), '000000');
    await _tap(tester, find.widgetWithText(FilledButton, 'Turn on'));
    await _until(tester, find.textContaining('That code is not right'));
    await tester.enterText(field('code'), codeOf(secret.replaceAll(' ', '')));
    await _tap(tester, find.widgetWithText(FilledButton, 'Turn on'));
    await _until(tester, find.text('I saved them'));
    await _tap(tester, find.text('I saved them'));
    await _bring(tester, find.text('Turn off'));
    await _tap(tester, find.text('Turn off'));
    await tester.enterText(field('password'), _password);
    await _tap(tester, find.widgetWithText(FilledButton, 'Turn off'));
    await _until(tester, find.text('Turn on'));
    expect(find.text('Turn off'), findsNothing);
  });

  testWidgets('asks for a two-factor or backup code', (tester) async {
    final (secret, backupCodes) = await ravi.useTwoFactor(_password);
    addTearDown(() => ravi.stopTwoFactor(_password));
    Future<void> send(String code, Finder expected) async {
      // The server allows three codes in ten seconds, also for tests.
      await tester.pump(const Duration(seconds: 11));
      await tester.enterText(find.byType(TextField), code);
      await _tap(tester, _signInButton);
      await _until(tester, expected);
    }

    await _connect(tester);
    await _signIn(tester, _ravi, expected: find.text('Use a backup code'));
    await send('12', find.text('Enter the 6 digits from your authenticator app.'));
    await send('000000', find.textContaining('That code is not right'));
    final code = codeOf(secret);
    await send('${code.substring(0, 3)} ${code.substring(3)}', find.byType(HomePage));

    await _logOut(tester);
    await _until(tester, find.text('Password'));
    await _signIn(tester, _ravi, expected: find.text('Use a backup code'));
    await _tap(tester, find.text('Use a backup code'));
    await send('wrong-code1', find.textContaining('That code is not right'));
    await send(backupCodes.first, find.byType(HomePage));
  });

  testWidgets('goes back to the login when the server ended the session', (tester) async {
    await _openAs(tester, asha);
    await _openList(tester);
    await asha.send('POST', '/auth/sign-out', {});
    await tester.fling(find.byType(CustomScrollView).hitTestable(), const Offset(0, 400), 2000);
    await _until(tester, find.text('Your session ended. Sign in again.'));
  });
}

final _signInButton = find.widgetWithText(FilledButton, 'Sign in');
final _rows = find.descendant(of: find.byType(CustomScrollView), matching: find.byType(InkWell)).hitTestable();

String _newName() => 'Test ${DateTime.now().millisecondsSinceEpoch}';

const _pdfName = 'made-up.pdf';
final _opened = <String>[];

/// The pages on which a phone lets someone choose a file belong to the phone, so a test cannot tap there.
class _PhoneWithPdf extends PhoneFiles {
  const _PhoneWithPdf();

  @override
  Future<PhoneFile?> choosePdf() async => PhoneFile(_pdfName, utf8.encode('%PDF-1.4 made up'));

  @override
  Future<PhoneFile?> chooseStatement() async => PhoneFile('made-up-statement.pdf', lockedStatement());

  /// Another app would cover this one for the rest of the test.
  @override
  Future<void> open(PhoneFile file) async => _opened.add(utf8.decode(file.bytes));

  @override
  Future<void> forgetOpened() async {}
}

class _PhoneWithTrades extends _PhoneWithPdf {
  const _PhoneWithTrades();

  static const _trades =
      'Symbol,Trade Date,Trade Type,Quantity,Price\nMADEUP,2026-10-01,buy,2,100\nMADEUP,2026-10-02,sell,1,110\n';

  @override
  Future<PhoneFile?> chooseStatement() async => PhoneFile('made-up-trades.csv', utf8.encode(_trades));
}

Future<void> _connect(WidgetTester tester, {List<Override> overrides = const []}) async {
  await tester.pumpWidget(richeButler(overrides: overrides));
  await _until(tester, find.text('Connect to your server'));
  await tester.enterText(find.byType(TextField), _server);
  await _tap(tester, find.text('Continue'));
  await _until(tester, find.text('Password'));
}

Future<void> _signIn(WidgetTester tester, String email, {String password = _password, Finder? expected}) async {
  final limit = find.textContaining('Too many tries');
  final next = expected ?? find.byType(HomePage);
  await tester.enterText(find.byType(TextField).first, email);
  await tester.enterText(find.byType(TextField).last, password);
  // What went wrong stands above it, and can push it off a small screen.
  await _closeKeyboard(tester);
  await tester.ensureVisible(_signInButton);
  await _tap(tester, _signInButton);
  await _until(tester, find.byWidgetPredicate((_) => next.evaluate().isNotEmpty || limit.evaluate().isNotEmpty));
  if (limit.evaluate().isEmpty) return;
  // The server allows five tries a minute, also for tests.
  await tester.pump(const Duration(seconds: 61));
  await _signIn(tester, email, password: password, expected: expected);
}

/// Opens the app with a session that is there already, to need fewer logins.
Future<void> _openAs(WidgetTester tester, DevServer person) async {
  await StorageService().writeServer(ServerAddress.parse(_server)!, person.cookies);
  await tester.pumpWidget(richeButler());
  await _until(tester, find.text('Net worth'));
}

/// What the server answers a program that uses this key.
Future<int> _statusOf(String key) async {
  final request = await HttpClient().getUrl(Uri.parse('$_server/api/v1/accounts'));
  request.headers.set('authorization', 'Bearer $key');
  final response = await request.close();
  await response.drain<void>();
  return response.statusCode;
}

Future<void> _openList(WidgetTester tester) async {
  await _tap(tester, find.text('Transactions'));
  await _until(tester, _rows);
}

Future<void> _add(
  WidgetTester tester, {
  required String name,
  required String amount,
  String kind = 'Spent',
  String? account,
  String? to,
  String? category,
}) async {
  await _tap(tester, find.byTooltip('Add'));
  await _until(tester, find.byKey(const Key('amount')));
  await _tap(tester, find.descendant(of: find.byType(SegmentedButton<EntryType>), matching: find.text(kind)));
  await tester.enterText(find.byKey(const Key('amount')), amount);
  await tester.enterText(find.byKey(const Key('description')), name);
  await _closeKeyboard(tester);
  for (final (label, choice) in [(kind == 'Received' ? 'Into' : 'From', account), ('To', to), ('Category', category)]) {
    if (choice == null) continue;
    final tile = find.widgetWithText(ChoiceTile, label);
    // A tile does nothing before its choices are there.
    await _until(tester, find.descendant(of: tile, matching: find.byIcon(LucideIcons.chevronDown)));
    await _tap(tester, tile);
    await _tap(tester, find.widgetWithText(ListTile, choice));
  }
  await _tap(tester, find.text('Save'));
  await _until(tester, find.byType(HomePage).hitTestable());
}

Future<void> _delete(WidgetTester tester, String name) async {
  await _tap(tester, find.text(name));
  await _tap(tester, find.text('Delete'));
  await _tap(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Delete')));
  await _until(tester, find.text(name), isGone: true);
}

/// Opens a page from the menu, or from the settings behind it. One group is open at a time.
Future<void> _openSection(WidgetTester tester, String name) async {
  // The way back from one of its pages leads to the settings.
  if (find.byType(SettingsPage).evaluate().isNotEmpty) await _tap(tester, find.byType(BackButton));
  await _tap(tester, find.byType(OwnAvatar));
  await _until(tester, find.byType(MenuSheet));
  if (await _openFrom(tester, find.byType(MenuSheet), name)) return;
  // The name of the button depends on the language, its picture does not.
  final settings = find.widgetWithIcon(MenuRow, LucideIcons.settings);
  await _bring(tester, settings);
  await _tap(tester, settings);
  await _until(tester, find.byType(SettingsPage));
  expect(await _openFrom(tester, find.byType(SettingsPage), name), isTrue, reason: name);
}

Future<bool> _openFrom(WidgetTester tester, Finder place, String name) async {
  // The page below can show the same words.
  final row = find.descendant(of: place, matching: find.widgetWithText(MenuRow, name));
  final groups = find.descendant(of: place, matching: find.byType(FoldingGroups));
  for (final group in tester.widget<FoldingGroups>(groups).groups) {
    if (row.evaluate().isNotEmpty) break;
    if (tester.widget<FoldingGroups>(groups).open == group.label) continue;
    final heading = find.descendant(of: groups, matching: find.widgetWithText(MenuRow, group.label)).first;
    await _bring(tester, heading);
    await _tap(tester, heading);
  }
  if (row.evaluate().isEmpty) return false;
  await _bring(tester, row);
  await _tap(tester, row);
  return true;
}

/// Scrolls down until it is in sight.
Future<void> _bring(WidgetTester tester, Finder finder) async {
  for (var i = 0; i < 50 && finder.evaluate().isEmpty; i++) {
    await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -200));
    await tester.pump(const Duration(milliseconds: 50));
  }
  await tester.ensureVisible(finder.first);
  await tester.pumpAndSettle();
}

/// Longer than the app gives its hidden page to start, so that what it says about a failure is seen.
const _toRead = Duration(seconds: 45);

/// A real server takes as long as it takes.
Future<void> _until(
  WidgetTester tester,
  Finder finder, {
  bool isGone = false,
  Duration patience = const Duration(seconds: 10),
}) async {
  final watch = Stopwatch()..start();
  while (watch.elapsed < patience) {
    await tester.pump(const Duration(milliseconds: 100));
    if (finder.evaluate().isEmpty == isGone) {
      if (patience == _toRead) debugPrint('Read after ${watch.elapsedMilliseconds} ms');
      await tester.pumpAndSettle();
      return;
    }
  }
  final shown = tester.allWidgets.whereType<Text>().map((text) => text.data).nonNulls.toSet();
  fail('${isGone ? 'Still there' : 'Not found'} after ${patience.inSeconds} seconds: $finder\nOn the screen: $shown');
}

/// It covers what is at the bottom of a real phone.
Future<void> _closeKeyboard(WidgetTester tester) async {
  FocusManager.instance.primaryFocus?.unfocus();
  // Or enterText believes that the field is still open, and types nothing.
  tester.binding.focusedEditable = null;
  await tester.pumpAndSettle();
  for (var i = 0; i < 30 && tester.view.viewInsets.bottom > 0; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
  await tester.pumpAndSettle();
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await _closeKeyboard(tester);
  // The page can still move after it was found, such as while the keyboard closes.
  for (var i = 0; i == 0 || (i < 10 && finder.hitTestable().evaluate().isEmpty); i++) {
    await _until(tester, finder.hitTestable());
  }
  await tester.tap(finder.hitTestable().last);
  await tester.pumpAndSettle();
}

/// It stands at the end of the menu, which can be longer than the screen.
Future<void> _logOut(WidgetTester tester) async {
  await _tap(tester, find.byType(OwnAvatar));
  final entry = find.text('Log out');
  for (var i = 0; i < 20 && entry.hitTestable().evaluate().isEmpty; i++) {
    await tester.drag(find.byType(ListView).hitTestable().last, const Offset(0, -200));
    await tester.pumpAndSettle();
  }
  await _tap(tester, entry);
}
