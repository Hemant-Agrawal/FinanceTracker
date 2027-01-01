import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/investment_place.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountHolds, CasPreview, CasResult, CasScheme;

/// The funds of a detailed CAS from CAMS or KFintech, before they are saved.
class CasImportPage extends ConsumerStatefulWidget {
  const CasImportPage({required this.file, required this.rows, this.onImported, super.key});

  final PhoneFile file;
  final List<String> rows;
  final Future<void> Function()? onImported;

  @override
  ConsumerState<CasImportPage> createState() => _CasImportPageState();
}

class _CasImportPageState extends ConsumerState<CasImportPage> with Sending {
  Account? _account;
  CasPreview? _preview;
  CasResult? _done;

  /// Funds that were sold long ago are part of the history too, so everything starts chosen.
  final _left = <int>{};

  List<Account> _places(Texts texts, List<Account>? accounts) =>
      placesFor(ref, accounts, AccountHolds.fund, texts.kindFunds);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _begin());
  }

  /// With no account to choose from, it goes into a new one, and can be looked at right away.
  Future<void> _begin() async {
    final List<Account> accounts;
    try {
      accounts = await ref.read(accountsProvider.future);
    } on Object {
      return; // The list of accounts says what went wrong.
    }
    if (!mounted) return;
    final place = soleBeginning(_places(Texts.of(context), accounts));
    if (place != null) await _look(place);
  }

  Future<void> _look(Account account) async {
    setState(() {
      _account = account;
      _preview = null;
      _left.clear();
    });
    await send(() async {
      final seen = await ref.read(importServiceProvider).previewCas(account, widget.rows);
      if (mounted) setState(() => _preview = seen);
    });
  }

  Future<void> _import(List<int> indexes) => send(
    () => ref.read(changesProvider).imports((service) async {
      final done = await service.importCas(_account!, widget.rows, indexes);
      if (mounted) setState(() => _done = done);
      await widget.onImported?.call();
    }),
  );

  Widget _row(Texts texts, CasScheme scheme) => FoundRow(
    name: scheme.name,
    about: [
      texts.folioWith(
        scheme.folio,
        scheme.newEntries > 0 ? countOf(scheme.newEntries, texts.newLineWord, texts.newLinesWord) : texts.nothingNew,
      ),
      if (scheme.after case final after?) ?unitsChange(texts, scheme.before, after),
    ].join('\n'),
    value: scheme.units > 0 ? scheme.value : null,
    trailing: texts.tradeSold,
    isChosen: !_left.contains(scheme.index),
    onChanged: isBusy
        ? null
        : (isChosen) => setState(() => isChosen ? _left.remove(scheme.index) : _left.add(scheme.index)),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final done = _done;
    if (done != null) {
      return FormPage(
        title: widget.file.name,
        action: texts.done,
        onSave: () => Navigator.of(context).pop(),
        children: [
          HoldingsDone(
            id: done.id,
            file: widget.file,
            text: [
              '${texts.importedCount(countOf(done.funds, texts.fundWord, texts.fundsWord))}.',
              if (done.entries > 0)
                texts.linesAdded(countOf(done.entries, texts.lineWas, texts.linesWere))
              else
                texts.everyLine,
            ].join(' '),
            onUndone: () => Navigator.of(context).pop(),
          ),
        ],
      );
    }
    final preview = _preview;
    final account = _account;
    final ready = [
      for (final scheme in preview?.schemes ?? const <CasScheme>[])
        if (scheme.problem == null) scheme,
    ];
    final stuck = [
      for (final scheme in preview?.schemes ?? const <CasScheme>[])
        if (scheme.problem != null) scheme,
    ];
    final chosen = [
      for (final scheme in ready)
        if (!_left.contains(scheme.index)) scheme.index,
    ];
    return FormPage(
      title: widget.file.name,
      isBusy: isBusy,
      busyText: preview == null ? texts.reading : texts.importing,
      failure: failure,
      action: preview == null
          ? texts.continueAction
          : texts.importCount(countOf(chosen.length, texts.fundWord, texts.fundsWord)),
      onSave: preview == null
          ? (account == null ? null : () => _look(account))
          : (chosen.isEmpty ? null : () => _import(chosen)),
      children: [
        PlaceTile(
          label: texts.investmentAccount,
          hint: texts.fundAccountHint,
          place: account,
          places: _places(texts, ref.watch(accountsProvider).value),
          isFixed: isBusy,
          onChosen: _look,
        ),
        if (preview != null && account != null) ...[
          Text(
            texts.casPeriod(
              Day(preview.from).full(texts.localeName),
              Day(preview.to).full(texts.localeName),
              account.name,
            ),
            style: context.styles.bodyMedium,
          ),
          if (account is! NewAccount)
            AmountText((show) => texts.casBalance(show(account.balance)), style: context.styles.bodyMedium),
          if (stuck.isNotEmpty)
            Section(
              title: texts.cannotImport,
              children: [
                for (final scheme in stuck) FoundRow(name: scheme.name, about: scheme.problem!, isWarning: true),
              ],
            ),
          // A server of an older version does not say what is here already.
          if (ready.any((scheme) => scheme.after == null))
            Section(title: texts.fundsInStatement, children: [for (final scheme in ready) _row(texts, scheme)])
          else
            ...changeSections(
              texts,
              ready,
              changeOf: (scheme) => changeOf(before: scheme.before, after: scheme.after!, entries: scheme.newEntries),
              row: (scheme) => _row(texts, scheme),
            ),
        ],
      ],
    );
  }
}
