import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/auth_service.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/night.dart';

/// While the app asks the server who is signed in, and when it does not answer.
class StartPage extends ConsumerWidget {
  const StartPage({this.error, super.key});

  final Object? error;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    if (error == null) {
      return Theme(
        data: darkTheme,
        child: Scaffold(
          body: Center(child: CircularProgressIndicator(semanticsLabel: texts.loading)),
        ),
      );
    }
    return NightPage(
      title: error is ServerTooOld ? texts.serverTooOldTitle : texts.noConnection,
      text: failureText(texts, error!),
      children: [
        NightButton(
          label: texts.tryAgain,
          icon: LucideIcons.rotateCw,
          onPressed: () => ref.invalidate(sessionProvider),
        ),
        const SizedBox(height: 8),
        TextButton(onPressed: () => ref.read(sessionProvider.notifier).forgetServer(), child: Text(texts.changeServer)),
      ],
    );
  }
}
