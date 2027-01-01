import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/link_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler/widgets/night.dart';
import 'package:richebutler/widgets/parts.dart';

const _source = 'https://github.com/Hemant-Agrawal/RicheButler';
const _guide = 'https://hemant-agrawal.github.io/RicheButler/docs';

/// Which versions run, and where to read more.
class AboutPage extends ConsumerWidget {
  const AboutPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final version = ref.watch(signedInProvider).me.version;
    final links = [
      (LucideIcons.sparkles, texts.whatIsNew, texts.whatChanged(version), '$_source/releases/tag/v$version'),
      (LucideIcons.bookOpen, texts.guideWord, texts.guideText, '$_guide/'),
      (LucideIcons.bug, texts.reportProblem, texts.reportText, '$_source/issues'),
      (LucideIcons.code, texts.sourceCode, texts.sourceText, _source),
    ];
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.aboutTitle)),
      body: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsets.all(Sizes.side),
          children: [
            Panel(
              child: Row(
                spacing: Sizes.side,
                children: [
                  ExcludeSemantics(child: Image.asset('assets/icon.png', width: 56, height: 56)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(appName, style: context.styles.titleMedium),
                        Text(texts.versions(appVersion, version), style: context.styles.bodySmall),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: Sizes.gap),
            Section(
              title: texts.moreAbout,
              children: [
                for (final (icon, label, about, address) in links)
                  ListTile(
                    leading: Icon(icon, size: 18, color: context.colors.muted),
                    title: Text(label, style: context.styles.titleSmall),
                    subtitle: Text(about, style: context.styles.bodySmall),
                    trailing: Icon(LucideIcons.externalLink, size: 14, color: context.colors.muted),
                    onTap: () => ref.read(openLinkProvider)(Uri.parse(address)),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
