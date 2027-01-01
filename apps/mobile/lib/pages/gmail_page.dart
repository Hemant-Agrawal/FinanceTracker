import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/mail_provider.dart';
import 'package:richebutler/services/mail_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show GmailConnection, GmailProblem;

/// Someone's own Gmail, from which payments and investment statements are read.
class GmailPage extends ConsumerWidget {
  const GmailPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final gmail = ref.watch(gmailProvider);
    final connection = gmail.value;
    final isConnected = connection?.email != null && connection?.problem != GmailProblem.ended;
    return SectionPage(
      title: texts.bankMail,
      subtitle: texts.bankMailText,
      error: gmail.hasValue ? gmail.error : null,
      onRefresh: () => ref.refresh(gmailProvider.future),
      children: [
        if (gmail.hasError && !gmail.hasValue)
          Problem(text: failureText(texts, gmail.error!), onRetry: () => ref.invalidate(gmailProvider))
        else if (!gmail.hasValue)
          const Skeleton(height: 120)
        else if (isConnected)
          _Connected(connection!)
        else ...[
          if (connection?.problem == GmailProblem.ended) Notice(texts.gmailEnded),
          const _Connect(),
        ],
        Text(texts.bankMailOnce, style: context.styles.bodyMedium),
        Text(texts.waitsUnder(texts.toCheck), style: context.styles.bodyMedium),
      ],
    );
  }
}

class _Connected extends ConsumerStatefulWidget {
  const _Connected(this.connection);

  final GmailConnection connection;

  @override
  ConsumerState<_Connected> createState() => _ConnectedState();
}

class _ConnectedState extends ConsumerState<_Connected> with Sending {
  bool _isLooking = false;

  Future<void> _look() async {
    setState(() => _isLooking = true);
    await send(() => ref.read(changesProvider).mail((service) => service.sync()));
    if (mounted) setState(() => _isLooking = false);
  }

  Future<void> _disconnect(Texts texts) async {
    final isSure = await confirm(context, title: texts.gmailDisconnectAsk, action: texts.disconnect);
    if (isSure && mounted) await send(() => ref.read(changesProvider).mail((service) => service.disconnect()));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final GmailConnection(:email, :lastSyncAt, :problem) = widget.connection;
    return Section(
      title: texts.connected,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 4,
            children: [
              Text(email ?? '', style: context.styles.titleSmall),
              Text(
                lastSyncAt == null ? texts.newMailOnly : texts.lastLooked(momentText(lastSyncAt, texts.localeName)),
                style: context.styles.bodySmall,
              ),
              if (problem == GmailProblem.unreachable)
                Text(texts.gmailSilent, style: context.styles.bodyMedium!.copyWith(color: context.colors.due)),
              FailureLine(failure),
              const SizedBox(height: 4),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: isBusy ? null : _look,
                    icon: const Icon(LucideIcons.refreshCw, size: 16),
                    label: Text(_isLooking ? texts.lookingNow : texts.lookNow),
                  ),
                  OutlinedButton(onPressed: isBusy ? null : () => _disconnect(texts), child: Text(texts.disconnect)),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// First a client of their own, then the yes at Google.
class _Connect extends ConsumerStatefulWidget {
  const _Connect();

  @override
  ConsumerState<_Connect> createState() => _ConnectState();
}

class _ConnectState extends ConsumerState<_Connect> with Sending {
  static final _guide = Uri.parse('https://hemant-agrawal.github.io/RicheButler/docs/money/bank-mail/');

  final _client = TextEditingController();
  final _secret = TextEditingController();
  final _address = TextEditingController();
  Uri? _google;
  GoogleAnswer? _waiting;

  @override
  void dispose() {
    _client.dispose();
    _secret.dispose();
    _address.dispose();
    unawaited(_waiting?.close());
    super.dispose();
  }

  Future<void> _start(Texts texts) => send(() async {
    final page = await ref
        .read(mailServiceProvider)
        .start(clientId: _client.text.trim(), clientSecret: _secret.text.trim());
    await _waiting?.close();
    _waiting = await GoogleAnswer.wait(page, thanks: texts.backToApp, onAnswer: _finish);
    if (!mounted) return unawaited(_waiting?.close());
    setState(() => _google = page);
  });

  Future<void> _finish(String address) async {
    if (!mounted) return;
    await send(() => ref.read(changesProvider).mail((service) => service.finish(address)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final google = _google;
    return Section(
      title: google == null ? texts.connectGmail : texts.agreeAtGoogle,
      children: [
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: google == null
                ? [
                    Text(texts.gmailClient, style: context.styles.bodyMedium),
                    LinkButton(_guide, label: texts.showSteps),
                    WordField(
                      key: const Key('client'),
                      label: texts.clientId,
                      controller: _client,
                      example: '….apps.googleusercontent.com',
                      maxLength: 250,
                      isPrivate: true,
                    ),
                    WordField(
                      key: const Key('secret'),
                      label: texts.clientSecret,
                      controller: _secret,
                      hint: texts.keptEncrypted,
                      maxLength: 200,
                      isPrivate: true,
                    ),
                    FailureLine(failure),
                    FilledButton(onPressed: isBusy ? null : () => _start(texts), child: Text(texts.continueAction)),
                  ]
                : [
                    Text(texts.googleStep, style: context.styles.bodyMedium),
                    LinkButton(google, label: texts.openGoogle, isMain: true),
                    Text(texts.googlePaste, style: context.styles.bodyMedium),
                    WordField(
                      key: const Key('address'),
                      label: texts.addressOfPage,
                      controller: _address,
                      example: 'http://127.0.0.1:47227/?state=…',
                      maxLength: 4000,
                      isPrivate: true,
                    ),
                    FailureLine(failure),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        FilledButton(
                          onPressed: isBusy ? null : () => _finish(_address.text.trim()),
                          child: Text(texts.connect),
                        ),
                        TextButton(
                          onPressed: isBusy
                              ? null
                              : () {
                                  unawaited(_waiting?.close());
                                  setState(() => _google = null);
                                },
                          child: Text(texts.cancel),
                        ),
                      ],
                    ),
                  ],
          ),
        ),
      ],
    );
  }
}
