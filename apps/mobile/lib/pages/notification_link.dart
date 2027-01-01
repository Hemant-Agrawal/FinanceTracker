import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/pages/about_page.dart';
import 'package:richebutler/pages/api_keys_page.dart';
import 'package:richebutler/pages/assistants_page.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/budgets_page.dart';
import 'package:richebutler/pages/cards_page.dart';
import 'package:richebutler/pages/gmail_page.dart';
import 'package:richebutler/pages/handover_page.dart';
import 'package:richebutler/pages/investments_page.dart';
import 'package:richebutler/pages/login_page.dart';
import 'package:richebutler/pages/messages_page.dart';
import 'package:richebutler/pages/people_page.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/link_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler_api/api.dart' show Space;

/// The page of the app for a path of the website. Empty for one that only the website has, such as those of admins.
Widget? pageOf(String link, List<Space> spaces) => switch (Uri.parse(link).pathSegments) {
  ['assistants'] => const AssistantsPage(),
  ['bills'] => const BillsPage(),
  ['budgets'] => const BudgetsPage(),
  ['cards'] => const CardsPage(),
  ['gmail'] => const GmailPage(),
  ['handover'] => const HandoverPage(),
  ['investments'] => const InvestmentsPage(),
  ['keys'] => const ApiKeysPage(),
  ['messages'] => const MessagesPage(),
  ['people'] => const PeoplePage(),
  ['settings'] => const LoginPage(),
  ['settings', 'about'] => const AboutPage(),
  ['splitting', final id] => SplitGroupPage(id, name: spaces.where((space) => space.id == id).firstOrNull?.name ?? ''),
  _ => null,
};

/// Opens what a notification is about.
Future<void> openNotificationLink(BuildContext context, WidgetRef ref, String link) async {
  final session = ref.read(signedInProvider);
  final page = pageOf(link, session.me.spaces);
  if (page != null) return openPage(context, page);
  await ref.read(openLinkProvider)(Uri.parse(session.address.origin).resolve(link));
}
