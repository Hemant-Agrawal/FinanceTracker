import 'package:flutter/services.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show CreatedLink;

/// A link that lets one person in, to send to them.
class SharedLink extends StatelessWidget {
  const SharedLink(this.link, {this.about, super.key});

  final CreatedLink link;

  /// What the one who opens it gets.
  final String? about;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          if (link.emailed case final isSent?)
            Text(
              isSent ? texts.sentByEmail : texts.emailFailed,
              style: context.styles.bodyMedium!.copyWith(color: isSent ? null : context.colors.loss),
            ),
          Text(texts.sendPrivately, style: context.styles.titleSmall),
          SelectableText(link.url, style: context.styles.bodyMedium),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: OutlinedButton.icon(
              icon: const Icon(LucideIcons.copy, size: 16),
              label: Text(texts.copyLink),
              onPressed: () async {
                final messenger = ScaffoldMessenger.of(context);
                await Clipboard.setData(ClipboardData(text: link.url));
                messenger
                  ..removeCurrentSnackBar()
                  ..showSnackBar(SnackBar(content: Text(texts.linkCopied)));
              },
            ),
          ),
          Text(texts.worksOnce(momentText(link.expiresAt, texts.localeName)), style: context.styles.bodySmall),
          if (about != null) Text(about!, style: context.styles.bodySmall),
        ],
      ),
    );
  }
}
