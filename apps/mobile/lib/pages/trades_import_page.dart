import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/stock_forms.dart';
import 'package:richebutler/pages/trade_columns.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/investment_place.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show
        Account,
        AccountHolds,
        HandEntryInput,
        StockExtraInput,
        TradeMapping,
        TradePreview,
        TradedStock,
        TradesImportInput,
        TradesInput,
        TradesResult;

/// The stocks in the tradebook of a broker, before they are saved.
class TradesImportPage extends ConsumerStatefulWidget {
  const TradesImportPage({required this.file, required this.text, super.key});

  final PhoneFile file;

  /// The file as CSV.
  final String text;

  @override
  ConsumerState<TradesImportPage> createState() => _TradesImportPageState();
}

class _TradesImportPageState extends ConsumerState<TradesImportPage> with Sending {
  Account? _account;

  /// Stays on screen while a change is being read.
  TradePreview? _preview;
  TradeMapping? _mapping;
  List<StockExtraInput> _extras = const [];

  /// The last change could not be read yet, or not at all.
  bool _isOutdated = true;
  final _left = <String>{};
  TradesResult? _done;

  List<Account> _places(Texts texts, List<Account>? accounts) =>
      placesFor(ref, accounts, AccountHolds.stock, texts.stocksAccount);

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
    if (place != null) {
      _account = place;
      await _look();
    }
  }

  Future<void> _look() async {
    setState(() => _isOutdated = true);
    await send(() async {
      final input = TradesInput(
        accountId: _account!.placeId,
        newAccount: _account!.newPlace,
        text: widget.text,
        mapping: _mapping,
        extras: _extras,
      );
      final seen = await ref.read(importServiceProvider).previewTrades(input);
      if (!mounted) return;
      setState(() {
        _preview = seen;
        _mapping = seen.mapping;
        _isOutdated = false;
      });
    });
  }

  Future<void> _changeColumns(TradePreview preview) async {
    final mapping = await openForm<TradeMapping>(
      context,
      TradeColumnsPage(columns: preview.columns, mapping: _mapping ?? preview.mapping),
    );
    if (mapping == null || !mounted) return;
    _mapping = mapping;
    await _look();
  }

  Future<void> _addMissing(TradedStock stock) async {
    final entry = await openForm<HandEntryInput>(context, MissingTradeForm(stock.symbol));
    if (entry == null || !mounted) return;
    _extras = [..._extras, StockExtraInput(key: stock.key, entry: entry)];
    await _look();
  }

  Future<void> _import(List<String> keys) => send(
    () => ref.read(changesProvider).imports((service) async {
      final input = TradesImportInput(
        accountId: _account!.placeId,
        newAccount: _account!.newPlace,
        text: widget.text,
        mapping: _mapping!,
        extras: _extras,
        keys: keys,
      );
      final done = await service.importTrades(input);
      if (mounted) setState(() => _done = done);
    }),
  );

  static String _describe(Texts texts, HandEntryInput entry) => switch (entry.type) {
    'split' => texts.splitBecame('${entry.from}', '${entry.to}'),
    'bonus' => texts.bonusNew('${entry.to}', '${entry.from}'),
    _ => '${texts.boughtWord} ${sharesOf(texts, entry.units!)}',
  };

  Widget _row(Texts texts, TradedStock stock) => FoundRow(
    name: stock.symbol,
    about: [
      if (stock.newTrades > 0) countOf(stock.newTrades, texts.newTradeWord, texts.newTradesWord) else texts.nothingNew,
      ?unitsChange(texts, stock.before, stock.units),
    ].join('\n'),
    trailing: stock.units > 0 ? sharesOf(texts, stock.units) : texts.tradeSold,
    isChosen: !_left.contains(stock.key),
    onChanged: isBusy ? null : (isChosen) => setState(() => isChosen ? _left.remove(stock.key) : _left.add(stock.key)),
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
              '${texts.importedCount(countOf(done.stocks, texts.stockWord, texts.stocksWord))}.',
              if (done.trades > 0)
                texts.tradesAdded(countOf(done.trades, texts.tradeWas, texts.tradesWere))
              else
                texts.everyTrade,
            ].join(' '),
            onUndone: () => Navigator.of(context).pop(),
          ),
        ],
      );
    }
    final account = _account;
    final preview = _preview;
    final stocks = preview?.stocks ?? const <TradedStock>[];
    final stuck = stocks.where((stock) => stock.problem != null).toList();
    final ready = stocks.where((stock) => stock.problem == null).toList();
    final chosen = [
      for (final stock in ready)
        if (!_left.contains(stock.key)) stock.key,
    ];
    return FormPage(
      title: widget.file.name,
      isBusy: isBusy,
      busyText: _isOutdated ? texts.reading : texts.importing,
      failure: failure,
      action: preview == null
          ? texts.continueAction
          : texts.importCount(countOf(chosen.length, texts.stockWord, texts.stocksWord)),
      onSave: preview == null
          ? (account == null ? null : _look)
          : (chosen.isEmpty || _isOutdated ? null : () => _import(chosen)),
      children: [
        PlaceTile(
          label: texts.investmentAccount,
          hint: texts.stockAccountHint,
          place: account,
          places: _places(texts, ref.watch(accountsProvider).value),
          isFixed: isBusy,
          onChosen: (place) {
            _account = place;
            _look();
          },
        ),
        if (preview != null) ...[
          ChoiceTile(
            icon: const IconTile(icon: LucideIcons.columns3, tint: 0),
            label: texts.columnsLook,
            value: texts.tradeColumnsText,
            onTap: isBusy ? null : () => _changeColumns(preview),
          ),
          if (preview.leftOut > 0)
            Text(
              texts.tradesLeftOut(countOf(preview.leftOut, texts.rowIs, texts.rowsAre)),
              style: context.styles.bodyMedium,
            ),
          if (stuck.isNotEmpty)
            Section(
              title: texts.somethingMissing,
              children: [
                for (final stock in stuck)
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FoundRow(name: stock.symbol, about: stock.problem!, isWarning: true),
                      Padding(
                        padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, 8),
                        child: OutlinedButton(
                          onPressed: isBusy ? null : () => _addMissing(stock),
                          child: Text(texts.addMissing),
                        ),
                      ),
                    ],
                  ),
              ],
            ),
          if (_extras.isNotEmpty)
            Section(
              title: texts.addedByYou,
              children: [
                for (final extra in _extras)
                  ListTile(
                    title: Text(
                      stocks.where((stock) => stock.key == extra.key).firstOrNull?.symbol ?? extra.key,
                      style: context.styles.titleSmall,
                    ),
                    subtitle: Text(
                      '${Day(extra.entry.date).full(texts.localeName)}: ${_describe(texts, extra.entry)}',
                      style: context.styles.bodySmall,
                    ),
                    trailing: IconButton(
                      tooltip: texts.remove,
                      icon: const Icon(LucideIcons.x, size: 18),
                      onPressed: isBusy
                          ? null
                          : () {
                              _extras = [
                                for (final other in _extras)
                                  if (!identical(other, extra)) other,
                              ];
                              _look();
                            },
                    ),
                  ),
              ],
            ),
          // A server of an older version does not say what is here already.
          if (ready.any((stock) => stock.isNew == null))
            Section(title: texts.stocksInFile, children: [for (final stock in ready) _row(texts, stock)])
          else
            ...changeSections(
              texts,
              ready,
              changeOf: (stock) => changeOf(before: stock.before, after: stock.units, entries: stock.newTrades),
              row: (stock) => _row(texts, stock),
            ),
          Text(texts.tradesNotSaved(account?.name ?? ''), style: context.styles.bodySmall),
        ],
      ],
    );
  }
}
