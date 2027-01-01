import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/code_page.dart';
import 'package:richebutler/pages/home_page.dart';
import 'package:richebutler/pages/own_password_page.dart';
import 'package:richebutler/pages/server_page.dart';
import 'package:richebutler/pages/sign_in_page.dart';
import 'package:richebutler/pages/start_page.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler/widgets/night.dart';

/// The whole app. Tests replace the storage and the network.
Widget richeButler({Look look = const Look(), List<Override> overrides = const []}) => ProviderScope(
  // Trying again is one tap, and a person can see what went wrong in the meantime.
  retry: (_, _) => null,
  overrides: [lookProvider.overrideWith(() => LookNotifier(look)), ...overrides],
  child: const RicheButlerApp(),
);

class RicheButlerApp extends ConsumerWidget {
  const RicheButlerApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    // A new key for each step, so nothing that was open on top stays there after someone was signed out.
    final (step, page) = switch (session) {
      AsyncValue(value: NoServer()) => ('server', const ServerPage()),
      AsyncValue(value: final SignedOut session) => ('signIn', SignInPage(session)),
      AsyncValue(value: NeedsCode()) => ('code', const CodePage()),
      AsyncValue(value: final NeedsOwnPassword session) => ('password', OwnPasswordPage(session)),
      AsyncValue(value: SignedIn()) => ('home', const HomePage()),
      _ => ('start', StartPage(error: session.isLoading ? null : session.error)),
    };
    return MaterialApp(
      key: ValueKey(step),
      title: appName,
      debugShowCheckedModeBanner: false,
      theme: lightTheme,
      darkTheme: darkTheme,
      themeMode: ref.watch(lookProvider.select((look) => look.theme)),
      localizationsDelegates: const [ServerWordsDelegate(), ...Texts.localizationsDelegates],
      supportedLocales: Texts.supportedLocales,
      // Plain English is that of America, with the month before the day in the calendar.
      localeListResolutionCallback: (wanted, supported) {
        final locale = basicLocaleListResolution(wanted, supported);
        return locale.languageCode == 'en' ? const Locale('en', 'IN') : locale;
      },
      home: page,
    );
  }
}
