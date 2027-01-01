import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show DateOrder, ImportPreview, StatementMapping;

/// Says which column of a statement holds what, when the server found it out wrong. Closes with the new choice.
class ImportColumnsPage extends StatefulWidget {
  const ImportColumnsPage({required this.preview, required this.mapping, super.key});

  final ImportPreview preview;

  /// The latest choice, also when the file could not be read with it.
  final StatementMapping mapping;

  @override
  State<ImportColumnsPage> createState() => _ImportColumnsPageState();
}

class _ImportColumnsPageState extends State<ImportColumnsPage> {
  // A copy, so that nothing changes before it is confirmed.
  late final StatementMapping _mapping = StatementMapping.fromJson(widget.mapping.toJson())!;

  void _split({required bool isSplit}) {
    final first = _mapping.amount ?? _mapping.moneyOut ?? _mapping.moneyIn ?? 0;
    final last = widget.preview.columns.length - 1;
    setState(() {
      _mapping
        ..amount = isSplit ? null : first
        ..direction = isSplit ? null : _mapping.direction
        ..spendingIsPositive = !isSplit && _mapping.spendingIsPositive
        ..moneyOut = isSplit ? first : null
        ..moneyIn = isSplit ? (first < last ? first + 1 : last) : null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    const icon = IconTile(icon: LucideIcons.columns3, tint: 0);
    final names = [
      for (final (index, name) in widget.preview.columns.indexed)
        (index, name.trim().isEmpty ? texts.columnNumber('${index + 1}') : name),
    ];
    Widget column(String label, int chosen, ValueChanged<int> onChosen) => OptionTile<int>(
      icon: icon,
      label: label,
      chosen: chosen,
      options: names,
      onChosen: (index) => setState(() => onChosen(index)),
    );
    Widget maybe(String label, int? chosen, ValueChanged<int?> onChosen) => OptionTile<int?>(
      icon: icon,
      label: label,
      chosen: chosen,
      options: [(null, texts.noneWord), ...names],
      onChosen: (index) => setState(() => onChosen(index)),
    );
    final isSplit = _mapping.amount == null;
    return FormPage(
      title: texts.columnsLook,
      action: texts.continueAction,
      onSave: () => Navigator.of(context).pop(_mapping),
      children: [
        column(texts.date, _mapping.date, (index) => _mapping.date = index),
        OptionTile<DateOrder>(
          icon: const IconTile(icon: LucideIcons.calendar, tint: 0),
          label: texts.howDates,
          chosen: _mapping.dateOrder,
          options: [
            (DateOrder.dmy, texts.dayFirst),
            (DateOrder.mdy, texts.monthFirst),
            (DateOrder.ymd, texts.yearFirst),
          ],
          onChosen: (order) => setState(() => _mapping.dateOrder = order),
        ),
        column(texts.descriptionWord, _mapping.description, (index) => _mapping.description = index),
        OptionTile<bool>(
          icon: icon,
          label: texts.amountsAreIn,
          chosen: isSplit,
          options: [(true, texts.twoColumns), (false, texts.oneColumn)],
          onChosen: (isSplit) => _split(isSplit: isSplit),
        ),
        if (isSplit) ...[
          maybe(texts.moneyOut, _mapping.moneyOut, (index) => _mapping.moneyOut = index),
          maybe(texts.moneyIn, _mapping.moneyIn, (index) => _mapping.moneyIn = index),
        ] else ...[
          column(texts.amount, _mapping.amount!, (index) => _mapping.amount = index),
          maybe(texts.drOrCr, _mapping.direction, (index) => _mapping.direction = index),
          if (_mapping.direction == null)
            OptionTile<bool>(
              icon: icon,
              label: texts.spendingIsWritten,
              chosen: _mapping.spendingIsPositive,
              options: [(false, texts.withMinus), (true, texts.withoutSign)],
              onChosen: (isPositive) => setState(() => _mapping.spendingIsPositive = isPositive),
            ),
        ],
        maybe(texts.balance, _mapping.balance, (index) => _mapping.balance = index),
      ],
    );
  }
}
