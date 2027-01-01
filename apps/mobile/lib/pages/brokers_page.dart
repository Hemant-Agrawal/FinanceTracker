import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/broker_forms.dart';
import 'package:richebutler/pages/broker_login_page.dart';
import 'package:richebutler/providers/brokers_provider.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/broker_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show BrokerConnection;

/// Reads shares and what was paid for them from a broker, instead of from a file.
class BrokersPage extends ConsumerWidget {
  const BrokersPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final brokers = ref.watch(brokersProvider);
    final list = brokers.value;
    void connect() => openForm<void>(context, const ConnectBrokerForm());
    return SectionPage(
      title: texts.brokers,
      subtitle: texts.brokersText,
      error: brokers.hasValue ? brokers.error : null,
      onRefresh: () => Future.wait([ref.refresh(brokersProvider.future), ref.refresh(accountsProvider.future)]),
      action: IconButton(
        tooltip: texts.connectBroker,
        icon: const Icon(LucideIcons.plus, size: 20),
        onPressed: list == null ? null : connect,
      ),
      children: [
        if (brokers.hasError && list == null)
          Problem(text: failureText(texts, brokers.error!), onRetry: () => ref.invalidate(brokersProvider))
        else if (list == null)
          const Skeleton(height: 120)
        else if (list.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.plug,
              title: texts.noBroker,
              text: texts.brokerOwnAccount,
              action: FilledButton(onPressed: connect, child: Text(texts.connectBroker)),
            ),
          )
        else
          Section(
            title: texts.connected,
            children: [for (final item in list) _BrokerRow(item, key: ValueKey(item.id))],
          ),
        Text(texts.brokersNotTrades, style: context.styles.bodySmall),
      ],
    );
  }
}

class _BrokerRow extends ConsumerStatefulWidget {
  const _BrokerRow(this.item, {super.key});

  final BrokerConnection item;

  @override
  ConsumerState<_BrokerRow> createState() => _BrokerRowState();
}

class _BrokerRowState extends ConsumerState<_BrokerRow> with Sending {
  static String _newState() {
    final random = Random.secure();
    return [for (var i = 0; i < 16; i++) random.nextInt(256).toRadixString(16).padLeft(2, '0')].join();
  }

  /// What the broker wants before it answers. Throws when the login was not finished.
  Future<String?> _pass(Texts texts, BrokerAccess access) async {
    switch (access) {
      case BrokerAccess.approve:
        return null;
      case BrokerAccess.token:
        return await openForm<String>(context, const BrokerTokenForm()) ?? (throw const _GaveUp());
      case BrokerAccess.login:
        final state = _newState();
        final page = await ref.read(brokersServiceProvider).login(widget.item.id, state);
        if (!mounted) throw const _GaveUp();
        return await ref.read(logInAtBrokerProvider)(context, page, state) ??
            (throw FormProblem(texts.loginNotFinished));
    }
  }

  Future<void> _update(Texts texts, BrokerAccess access) => send(() async {
    final String? pass;
    try {
      pass = await _pass(texts, access);
    } on _GaveUp {
      return;
    }
    final reading = await ref.read(brokersServiceProvider).read(widget.item.id, pass: pass);
    if (!mounted) return;
    ref.invalidate(brokersProvider);
    await openForm<void>(context, BrokerReviewPage(item: widget.item, reading: reading));
  });

  Future<void> _disconnect(Texts texts, String name) async {
    final isSure = await confirm(context, title: texts.brokerDisconnectAsk(name), action: texts.disconnect);
    if (!isSure || !mounted) return;
    await send(() => ref.read(changesProvider).brokers((service) => service.disconnect(widget.item.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final BrokerConnection(:broker, :account, :lastReadAt) = widget.item;
    final look = brokerLook(texts, broker);
    final name = look?.name ?? '$broker';
    return Padding(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 8, Sizes.side, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: context.styles.titleSmall),
              Text(
                lastReadAt == null
                    ? texts.notReadInto(account)
                    : texts.lastReadInto(account, momentText(lastReadAt, texts.localeName)),
                style: context.styles.bodySmall,
              ),
            ],
          ),
          if (look != null && look.access == BrokerAccess.approve) ...[
            Text(texts.growwFirst, style: context.styles.bodyMedium),
            LinkButton(look.site),
          ],
          FailureLine(failure),
          Wrap(
            alignment: WrapAlignment.end,
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: isBusy ? null : () => _disconnect(texts, name),
                child: Text(texts.disconnect, semanticsLabel: texts.disconnectNamed(name)),
              ),
              if (look != null)
                FilledButton(
                  onPressed: isBusy ? null : () => _update(texts, look.access),
                  child: Text(isBusy ? texts.reading : texts.updateWord, semanticsLabel: texts.updateFrom(name)),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// They closed a form that was needed.
class _GaveUp implements Exception {
  const _GaveUp();
}
