import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show DateOrder, TradeMapping;

/// Says which column of a tradebook holds what, when the server found it out wrong. Closes with the new choice.
class TradeColumnsPage extends StatefulWidget {
  const TradeColumnsPage({required this.columns, required this.mapping, super.key});

  final List<String> columns;
  final TradeMapping mapping;

  @override
  State<TradeColumnsPage> createState() => _TradeColumnsPageState();
}

class _TradeColumnsPageState extends State<TradeColumnsPage> {
  // A copy, so that nothing changes before it is confirmed.
  late final TradeMapping _mapping = TradeMapping.fromJson(widget.mapping.toJson())!;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    const icon = IconTile(icon: LucideIcons.columns3, tint: 0);
    final names = namesOfColumns(texts, widget.columns);
    Widget column(String label, int chosen, ValueChanged<int> onChosen) => OptionTile<int>(
      icon: icon,
      label: label,
      chosen: chosen,
      options: names,
      onChosen: (index) => setState(() => onChosen(index)),
    );
    Widget maybe(String label, int? chosen, ValueChanged<int?> onChosen, [String? none]) => OptionTile<int?>(
      icon: icon,
      label: label,
      chosen: chosen,
      options: [(null, none ?? texts.noneWord), ...names],
      onChosen: (index) => setState(() => onChosen(index)),
    );
    return FormPage(
      title: texts.columnsLook,
      action: texts.continueAction,
      onSave: () => Navigator.of(context).pop(_mapping),
      children: [
        column(texts.date, _mapping.date, (index) => _mapping.date = index),
        DateOrderTile(_mapping.dateOrder, onChosen: (order) => setState(() => _mapping.dateOrder = order)),
        column(texts.stockColumn, _mapping.symbol, (index) => _mapping.symbol = index),
        maybe('ISIN', _mapping.isin, (index) => _mapping.isin = index),
        maybe(texts.buyOrSell, _mapping.side, (index) => _mapping.side = index, texts.salesNegative),
        column(texts.quantity, _mapping.quantity, (index) => _mapping.quantity = index),
        maybe(texts.priceOfOneColumn, _mapping.price, (index) => _mapping.price = index),
        maybe(texts.totalWord, _mapping.amount, (index) => _mapping.amount = index),
        maybe(texts.charges, _mapping.charges, (index) => _mapping.charges = index),
        maybe(texts.tradeNumber, _mapping.tradeId, (index) => _mapping.tradeId = index),
      ],
    );
  }
}

/// The columns of a file, by number where they have no name.
List<(int, String)> namesOfColumns(Texts texts, List<String> columns) => [
  for (final (index, name) in columns.indexed) (index, name.trim().isEmpty ? texts.columnNumber('${index + 1}') : name),
];

class DateOrderTile extends StatelessWidget {
  const DateOrderTile(this.chosen, {required this.onChosen, super.key});

  final DateOrder chosen;
  final ValueChanged<DateOrder> onChosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return OptionTile<DateOrder>(
      icon: const IconTile(icon: LucideIcons.calendar, tint: 0),
      label: texts.howDates,
      chosen: chosen,
      options: [(DateOrder.dmy, texts.dayFirst), (DateOrder.mdy, texts.monthFirst), (DateOrder.ymd, texts.yearFirst)],
      onChosen: onChosen,
    );
  }
}
