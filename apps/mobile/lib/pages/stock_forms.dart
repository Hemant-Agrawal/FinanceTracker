import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, HandEntryInput, HandTarget, Holding, PriceInput, PricesInput;

/// The names are those of the server.
enum _Trade { buy, sell, split, bonus, payout }

/// Shares and their prices have up to four decimals.
int? _fine(String typed) => parseMoney(typed, decimals: 4);

/// What is typed about one trade, split or dividend.
class _TradeDraft {
  _Trade type = _Trade.buy;
  Day day = Day.today();
  String units = '';
  String price = '';
  String amount = '';
  String from = '1';
  String to = '';

  /// The numbers of a split mean something else for a bonus.
  void change(_Trade type) {
    this.type = type;
    from = '1';
    to = '';
  }

  HandEntryInput read(Texts texts) {
    switch (type) {
      case _Trade.buy || _Trade.sell:
        final (units, price) = (_fine(this.units) ?? 0, _fine(this.price) ?? 0);
        if (units <= 0 || price <= 0) throw FormProblem(texts.tradeInvalid);
        return HandEntryInput(type: type.name, date: day, units: units, price: price);
      case _Trade.split || _Trade.bonus:
        final (from, to) = (int.tryParse(this.from) ?? 0, int.tryParse(this.to) ?? 0);
        if (from < 1 || to < 1 || from > 1000 || to > 1000) throw FormProblem(texts.tradeInvalid);
        return HandEntryInput(type: type.name, date: day, from: from, to: to);
      case _Trade.payout:
        final amount = parseMoney(this.amount) ?? 0;
        if (amount <= 0) throw FormProblem(texts.tradeAmountInvalid);
        return HandEntryInput(type: type.name, date: day, amount: amount);
    }
  }

  List<Widget> fields(BuildContext context, void Function(VoidCallback change) update) {
    final texts = Texts.of(context);
    Widget hint(String text) => Text(text, style: context.styles.bodySmall);
    return [
      DayTile(
        label: type == _Trade.split || type == _Trade.bonus ? texts.exDate : texts.when,
        day: day,
        last: Day.today(),
        onChosen: (chosen) => update(() => day = chosen),
      ),
      ...switch (type) {
        _Trade.buy || _Trade.sell => [
          NumberField(
            key: const Key('units'),
            label: texts.sharesLabel,
            text: units,
            decimals: 4,
            example: '10',
            onChanged: (text) => units = text,
          ),
          NumberField(
            key: const Key('price'),
            label: texts.priceOfOne,
            text: price,
            decimals: 4,
            sign: '₹',
            onChanged: (text) => price = text,
          ),
        ],
        _Trade.split || _Trade.bonus => [
          hint(texts.exDateHint),
          // A new key clears the numbers, because they mean something else now.
          NumberField(
            key: Key('from ${type.name}'),
            label: type == _Trade.split ? texts.thisManyShares : texts.forEvery,
            text: from,
            decimals: 0,
            hint: type == _Trade.bonus ? hint(texts.sharesYouHeld) : null,
            onChanged: (text) => from = text,
          ),
          NumberField(
            key: Key('to ${type.name}'),
            label: type == _Trade.split ? texts.became : texts.youGot,
            text: to,
            decimals: 0,
            hint: hint(type == _Trade.split ? texts.splitHint : texts.newShares),
            onChanged: (text) => to = text,
          ),
        ],
        _Trade.payout => [
          NumberField(
            key: const Key('received'),
            label: texts.receivedTotal,
            text: amount,
            sign: '₹',
            onChanged: (text) => amount = text,
          ),
        ],
      },
    ];
  }
}

/// What is missing in the file of a broker for one stock. Closes with it, because it is saved with the import.
class MissingTradeForm extends ConsumerStatefulWidget {
  const MissingTradeForm(this.symbol, {super.key});

  final String symbol;

  @override
  ConsumerState<MissingTradeForm> createState() => _MissingTradeFormState();
}

class _MissingTradeFormState extends ConsumerState<MissingTradeForm> with Sending {
  final _draft = _TradeDraft()..type = _Trade.split;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.missingFor(widget.symbol),
      action: texts.add,
      failure: failure,
      onSave: () => send(() async => Navigator.of(context).pop(_draft.read(texts))),
      children: [
        ChoicePills(
          title: texts.whatHappened,
          options: [
            (_Trade.split, texts.tradeSplit),
            (_Trade.bonus, texts.tradeBonus),
            (_Trade.buy, texts.tradeBought),
          ],
          chosen: _draft.type,
          onChosen: (type) => setState(() => _draft.change(type)),
        ),
        ..._draft.fields(context, setState),
      ],
    );
  }
}

/// Something that no file has: an IPO allotment, a split, bonus shares or a dividend.
class TradeForm extends ConsumerStatefulWidget {
  const TradeForm(this.stock, {super.key});

  final Holding stock;

  @override
  ConsumerState<TradeForm> createState() => _TradeFormState();
}

class _TradeFormState extends ConsumerState<TradeForm> with Sending {
  final _draft = _TradeDraft();

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: widget.stock.name,
      action: texts.add,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final entry = _draft.read(texts);
        final target = HandTarget(holdingId: widget.stock.id);
        return ref.read(changesProvider).wealth((service) => service.addTrade(target, entry));
      }),
      children: [
        ChoicePills(
          title: texts.whatHappened,
          options: [
            (_Trade.buy, texts.tradeBought),
            (_Trade.sell, texts.tradeSold),
            (_Trade.split, texts.tradeSplit),
            (_Trade.bonus, texts.tradeBonus),
            (_Trade.payout, texts.tradeDividend),
          ],
          chosen: _draft.type,
          onChosen: (type) => setState(() => _draft.change(type)),
        ),
        ..._draft.fields(context, setState),
      ],
    );
  }
}

/// Adds the first purchase of a stock that is in no file, such as shares from an IPO. Answers true once it is there.
class NewStockForm extends ConsumerStatefulWidget {
  const NewStockForm({super.key});

  @override
  ConsumerState<NewStockForm> createState() => _NewStockFormState();
}

class _NewStockFormState extends ConsumerState<NewStockForm> with Sending {
  final _draft = _TradeDraft();
  final _symbol = TextEditingController();
  String? _accountId;

  @override
  void dispose() {
    _symbol.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts, Account account) async {
    final navigator = Navigator.of(context);
    final isAdded = await send(() {
      final symbol = _symbol.text.trim();
      if (symbol.isEmpty) throw FormProblem(texts.nameMissing);
      final entry = _draft.read(texts);
      final target = HandTarget(accountId: account.id, symbol: symbol);
      return ref.read(changesProvider).wealth((service) => service.addTrade(target, entry));
    });
    if (isAdded && mounted) navigator.pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final accounts = ref.watch(accountsProvider);
    final usable = [
      for (final account in accounts.value ?? const <Account>[])
        if (account.canEdit &&
            account.kind == AccountKind.investment &&
            (account.holds == null || account.holds == AccountHolds.stock))
          account,
    ];
    final account = usable.where((account) => account.id == _accountId).firstOrNull ?? usable.firstOrNull;
    return FormPage(
      title: texts.addStockByHand,
      action: texts.add,
      isBusy: isBusy,
      failure: failure ?? (accounts.hasValue ? null : accounts.error),
      onSave: account == null ? null : () => _save(texts, account),
      children: account == null
          ? [
              if (accounts.hasValue)
                Message(
                  icon: LucideIcons.chartCandlestick,
                  title: texts.investmentFirst,
                  text: texts.investmentFirstText,
                ),
            ]
          : [
              AccountTile(
                label: texts.investmentAccount,
                account: account,
                accounts: usable,
                onChosen: (id) => setState(() => _accountId = id),
              ),
              Text(texts.investmentAccountHint, style: context.styles.bodySmall),
              WordField(
                key: const Key('symbol'),
                label: texts.symbol,
                controller: _symbol,
                maxLength: 50,
                example: 'INFY',
                hint: texts.symbolHint,
              ),
              ..._draft.fields(context, setState),
            ],
    );
  }
}

/// What the stocks cost by now. There is no free service for that, so someone types it in.
class PricesForm extends ConsumerStatefulWidget {
  const PricesForm(this.stocks, {super.key});

  final List<Holding> stocks;

  @override
  ConsumerState<PricesForm> createState() => _PricesFormState();
}

class _PricesFormState extends ConsumerState<PricesForm> with Sending {
  final _typed = <String, String>{};
  Day _day = Day.today();

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.updatePrices,
      action: texts.savePrices,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final prices = [
          for (final stock in widget.stocks)
            if (_typed[stock.id]?.trim() case final text? when text.isNotEmpty)
              PriceInput(
                holdingId: stock.id,
                price: switch (_fine(text)) {
                  final price? when price > 0 => price,
                  _ => throw FormProblem(texts.priceInvalid(stock.name)),
                },
              ),
        ];
        if (prices.isEmpty) throw FormProblem(texts.priceMissing);
        return ref
            .read(changesProvider)
            .wealth((service) => service.setPrices(PricesInput(date: _day, prices: prices)));
      }),
      children: [
        DayTile(label: texts.pricesOf, day: _day, last: Day.today(), onChosen: (day) => setState(() => _day = day)),
        Text(texts.keepPrice, style: context.styles.bodySmall),
        for (final stock in widget.stocks)
          NumberField(
            key: ValueKey(stock.id),
            label: stock.name,
            text: _typed[stock.id] ?? '',
            decimals: 4,
            sign: '₹',
            example: fineText(stock.price, least: 2),
            onChanged: (text) => _typed[stock.id] = text,
          ),
      ],
    );
  }
}
