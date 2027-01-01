import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/brokers_provider.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/broker_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show
        Account,
        AccountHolds,
        Broker,
        BrokerConnection,
        BrokerInput,
        BrokerReading,
        DematPreview,
        DematResult,
        DematStatus;

class ConnectBrokerForm extends ConsumerStatefulWidget {
  const ConnectBrokerForm({super.key});

  @override
  ConsumerState<ConnectBrokerForm> createState() => _ConnectBrokerFormState();
}

class _ConnectBrokerFormState extends ConsumerState<ConnectBrokerForm> with Sending {
  static const _brokers = [Broker.zerodha, Broker.upstox, Broker.groww, Broker.indmoney];

  final _key = TextEditingController();
  final _secret = TextEditingController();
  Broker _broker = Broker.zerodha;
  Account? _account;

  @override
  void dispose() {
    _key.dispose();
    _secret.dispose();
    super.dispose();
  }

  Future<void> _connect(Texts texts, {required bool hasKeys}) => sendAndClose(() {
    final account = _account ?? (throw FormProblem(texts.chooseTheAccount));
    // Without a key, the server says what is missing.
    final input = BrokerInput(
      broker: '$_broker',
      accountId: account.id,
      key: hasKeys ? _key.text.trim() : null,
      secret: hasKeys ? _secret.text.trim() : null,
    );
    return ref.read(changesProvider).brokers((service) => service.connect(input));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = brokerLook(texts, _broker)!;
    final hasKeys = look.access != BrokerAccess.token;
    final used = {for (final item in ref.watch(brokersProvider).value ?? const <BrokerConnection>[]) item.accountId};
    final accounts = [
      for (final account in accountsFor(ref, AccountHolds.stock))
        if (!used.contains(account.id)) account,
    ];
    final isMissing = ref.watch(accountsProvider).hasValue && accounts.isEmpty;
    return FormPage(
      title: texts.connectBroker,
      action: texts.connect,
      isBusy: isBusy,
      failure: failure,
      onSave: isMissing ? null : () => _connect(texts, hasKeys: hasKeys),
      children: [
        if (isMissing)
          InvestmentAccountMissing(texts.brokerOwnAccount)
        else ...[
          OptionTile<Broker>(
            icon: const IconTile(icon: LucideIcons.plug, tint: 1),
            label: texts.brokerWord,
            chosen: _broker,
            options: [for (final broker in _brokers) (broker, brokerLook(texts, broker)!.name)],
            onChosen: (broker) => setState(() {
              _broker = broker;
              _key.clear();
              _secret.clear();
              failure = null;
            }),
          ),
          Text(look.steps, style: context.styles.bodyMedium),
          LinkButton(look.site),
          if (look.access == BrokerAccess.login)
            CopyLine(
              label: texts.redirectUrl,
              value: ref.watch(brokersServiceProvider).returnAddress,
              hint: texts.redirectHint,
            ),
          if (hasKeys) ...[
            WordField(label: texts.apiKey, controller: _key, maxLength: 500, isPrivate: true, key: const Key('key')),
            WordField(
              label: texts.apiSecret,
              controller: _secret,
              maxLength: 500,
              isPrivate: true,
              hint: texts.apiSecretHint,
              key: const Key('secret'),
            ),
          ],
          AccountTile(
            label: texts.intoInvestment,
            empty: texts.chooseTheAccount,
            account: _account,
            accounts: accounts,
            onChosen: (id) => setState(() => _account = accounts.firstWhere((account) => account.id == id)),
          ),
          Text(texts.brokerAccountHint, style: context.styles.bodySmall),
        ],
      ],
    );
  }
}

/// For the broker that has people copy a token. Closes with it.
class BrokerTokenForm extends StatefulWidget {
  const BrokerTokenForm({super.key});

  @override
  State<BrokerTokenForm> createState() => _BrokerTokenFormState();
}

class _BrokerTokenFormState extends State<BrokerTokenForm> {
  final _token = TextEditingController();

  @override
  void dispose() {
    _token.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final site = brokerLook(texts, Broker.indmoney)!.site;
    return ListenableBuilder(
      listenable: _token,
      builder: (context, _) {
        final token = _token.text.trim();
        return FormPage(
          title: texts.tokenTitle,
          action: texts.readShares,
          onSave: token.isEmpty ? null : () => Navigator.of(context).pop(token),
          children: [
            Text(texts.tokenText(site.host), style: context.styles.bodyMedium),
            LinkButton(site),
            WordField(label: texts.accessToken, controller: _token, maxLength: 5000, isPrivate: true),
          ],
        );
      },
    );
  }
}

/// What an update would change. Nothing is saved before the person agrees.
class BrokerReviewPage extends ConsumerStatefulWidget {
  const BrokerReviewPage({required this.item, required this.reading, super.key});

  final BrokerConnection item;
  final BrokerReading reading;

  @override
  ConsumerState<BrokerReviewPage> createState() => _BrokerReviewPageState();
}

class _BrokerReviewPageState extends ConsumerState<BrokerReviewPage> with Sending {
  DematPreview? _preview;
  DematResult? _done;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _look());
  }

  Future<void> _look() => send(() async {
    final preview = await ref.read(brokersServiceProvider).preview(widget.item.id, widget.reading);
    if (mounted) setState(() => _preview = preview);
  });

  Future<void> _save() => send(
    () => ref.read(changesProvider).brokers((service) async {
      final done = await service.save(widget.item.id, widget.reading);
      if (mounted) setState(() => _done = done);
    }),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final BrokerReviewPage(:item, :reading) = widget;
    final name = brokerLook(texts, item.broker)?.name ?? '${item.broker}';
    final done = _done;
    if (done != null) {
      return FormPage(
        title: name,
        action: texts.done,
        onSave: () => Navigator.of(context).pop(),
        children: [
          HoldingsDone(
            id: done.id,
            text: done.count > 0
                ? texts.addedOrChanged(countOf(done.count, texts.holdingWord, texts.holdingsWord))
                : texts.onlyPrices,
            onUndone: () => Navigator.of(context).pop(),
          ),
        ],
      );
    }
    final preview = _preview;
    final unpriced = {
      for (final holding in reading.holdings)
        if (holding.price == null) holding.isin,
    };
    return FormPage(
      title: texts.nameInto(name, item.account),
      isBusy: isBusy,
      busyText: preview == null ? texts.reading : null,
      failure: failure,
      action: preview == null ? texts.tryAgain : texts.save,
      onSave: preview == null ? _look : _save,
      children: [
        Text(texts.heldAtEnd(Day(reading.date).full(texts.localeName)), style: context.styles.bodyMedium),
        if (reading.leftOut.isNotEmpty) Notice(texts.notReadableLeft(reading.leftOut.join(', '))),
        if (preview == null)
          if (failure == null) const Skeleton(height: 200) else const SizedBox.shrink()
        else
          Panel(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final one in preview.items)
                  FoundRow(
                    name: one.name,
                    about: [
                      // What was sold is not at the broker any more.
                      texts.unitsAtBroker(fineText(one.units)),
                      '${dematStatus(texts, one)}${unpriced.contains(one.isin) ? '\n${texts.noPriceCame}' : ''}',
                    ].join(' '),
                    value: one.value,
                    isWarning: one.status == DematStatus.differs,
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
