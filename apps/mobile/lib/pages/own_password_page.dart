import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/widgets/night.dart';

/// For a login an admin made. The first version of the app sends people to the browser for this.
class OwnPasswordPage extends ConsumerWidget {
  const OwnPasswordPage(this.session, {super.key});

  final NeedsOwnPassword session;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    return NightPage(
      title: texts.ownPasswordTitle,
      text: texts.ownPasswordText(session.address.origin),
      children: [
        NightButton(
          label: texts.signIn,
          icon: LucideIcons.logIn,
          onPressed: () => ref.read(sessionProvider.notifier).startOver(),
        ),
      ],
    );
  }
}
