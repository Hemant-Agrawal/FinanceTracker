import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/investments_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, AccountKind, DematItem, DematStatus, PastHoldingImport;

/// 1 fund, or 1,234 funds.
String countOf(int count, String one, String many) => '${groupDigits('$count')} ${count == 1 ? one : many}';

/// 1 share, or 2.5 shares.
String sharesOf(Texts texts, int units) => '${fineText(units)} ${units == 10000 ? texts.shareWord : texts.sharesWord}';

/// What an import does to a fund or stock.
enum Change { added, changed, same }

/// [before] is empty for what is not here yet.
Change changeOf({required int? before, required int after, required int entries}) => before == null
    ? Change.added
    : entries > 0 || before != after
    ? Change.changed
    : Change.same;

/// How many there are now and after the import. Empty when the number stays as it is, or there are none yet.
String? unitsChange(Texts texts, int? before, int after) => before == null || before == after
    ? null
    : texts.unitsChange(
        fineText(before),
        fineText(after),
        '${after > before ? '+' : '−'}${fineText((after - before).abs())}',
      );

/// The funds or stocks of an import by what happens to them: new, changed, and last those that stay the same.
List<Widget> changeSections<T>(
  Texts texts,
  List<T> items, {
  required Change Function(T item) changeOf,
  required Widget Function(T item) row,
}) => [
  for (final (change, title) in [
    (Change.added, texts.newStatus),
    (Change.changed, texts.changedGroup),
    (Change.same, texts.unchangedGroup),
  ])
    if (items.where((item) => changeOf(item) == change).toList() case final rows when rows.isNotEmpty)
      Section(title: '$title (${rows.length})', children: [for (final item in rows) row(item)]),
];

/// What importing a holding would do to what is here.
String dematStatus(Texts texts, DematItem item) => switch (item.status) {
  DematStatus.new_ => texts.newStatus,
  DematStatus.changed => unitsChange(texts, item.before, item.units) ?? texts.changedGroup,
  DematStatus.differs => texts.dematDiffers(fineText(item.before)),
  _ => texts.dematSame,
};

/// The accounts that funds or stocks can go into. Those that hold some already come first.
List<Account> accountsFor(WidgetRef ref, AccountHolds holds) {
  final usable = [
    for (final account in ref.watch(accountsProvider).value ?? const <Account>[])
      if (account.canEdit &&
          account.kind == AccountKind.investment &&
          (account.holds == null || account.holds == holds))
        account,
  ];
  return [...usable.where((account) => account.holds == holds), ...usable.where((account) => account.holds == null)];
}

/// Shown when nothing can be imported into.
class InvestmentAccountMissing extends StatelessWidget {
  const InvestmentAccountMissing(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) =>
      Message(icon: LucideIcons.fileUp, title: Texts.of(context).investmentFirst, text: text);
}

/// A fund or stock in a file, with a box when it can be left out.
class FoundRow extends StatelessWidget {
  const FoundRow({
    required this.name,
    required this.about,
    this.value,
    this.trailing,
    this.isWarning = false,
    this.isChosen,
    this.onChanged,
    super.key,
  });

  final String name;
  final String about;
  final int? value;

  /// Stands where the value would.
  final String? trailing;
  final bool isWarning;
  final bool? isChosen;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final isChosen = this.isChosen;
    final row = Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
      child: Row(
        spacing: 12,
        children: [
          if (isChosen != null)
            ExcludeSemantics(
              child: Icon(
                isChosen ? LucideIcons.squareCheck : LucideIcons.square,
                size: 20,
                color: isChosen ? context.colors.accent : context.colors.muted,
              ),
            ),
          if (isWarning) Icon(LucideIcons.triangleAlert, size: 16, color: context.colors.due),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: context.styles.titleSmall),
                Text(about, style: context.styles.bodySmall),
                if (context.hasLargeText) ?_side(context),
              ],
            ),
          ),
          if (!context.hasLargeText) ?_side(context),
        ],
      ),
    );
    if (isChosen == null) return row;
    return MergeSemantics(
      child: Semantics(
        checked: isChosen,
        child: InkWell(onTap: () => onChanged?.call(!isChosen), child: row),
      ),
    );
  }

  Widget? _side(BuildContext context) => switch ((value, trailing)) {
    (final value?, _) => Amount(value, style: context.styles.titleSmall),
    (_, final trailing?) => Text(trailing, style: context.styles.bodySmall),
    _ => null,
  };
}

/// What came of an import of funds or stocks, with the way back. The original is kept meanwhile.
class HoldingsDone extends ConsumerStatefulWidget {
  const HoldingsDone({required this.id, required this.text, required this.onUndone, this.file, super.key});

  final String id;
  final String text;

  /// Empty when it did not come from a file.
  final PhoneFile? file;
  final VoidCallback onUndone;

  @override
  ConsumerState<HoldingsDone> createState() => _HoldingsDoneState();
}

class _HoldingsDoneState extends ConsumerState<HoldingsDone> with Sending {
  Future<void> _undo() async {
    final isUndone = await send(() => ref.read(changesProvider).imports((service) => service.undoHoldings(widget.id)));
    if (isUndone) widget.onUndone();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Notice(
      isGood: true,
      widget.text,
      action: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              TextButton(
                onPressed: isBusy ? null : () => openPage(context, const InvestmentsPage()),
                child: Text(texts.seeInvestments),
              ),
              TextButton(onPressed: isBusy ? null : _undo, child: Text(texts.undoImport)),
            ],
          ),
          FailureLine(failure),
          if (widget.file case final file?) KeepFile(file, holdings: widget.id),
        ],
      ),
    );
  }
}

/// Earlier files of funds and stocks. Only the newest of each account can be taken back.
class PastHoldingImports extends ConsumerWidget {
  const PastHoldingImports({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final list = ref.watch(pastHoldingImportsProvider).value ?? const <PastHoldingImport>[];
    if (list.isEmpty) return const SizedBox.shrink();
    return Section(
      title: Texts.of(context).pastImports,
      children: [for (final item in list) _PastImport(item, key: ValueKey(item.id))],
    );
  }
}

class _PastImport extends ConsumerStatefulWidget {
  const _PastImport(this.item, {super.key});

  final PastHoldingImport item;

  @override
  ConsumerState<_PastImport> createState() => _PastImportState();
}

class _PastImportState extends ConsumerState<_PastImport> with Sending {
  Future<void> _undo(Texts texts) async {
    final isSure = await confirm(context, title: texts.takeBackAsk, action: texts.undoImport);
    if (!isSure || !mounted) return;
    await send(() => ref.read(changesProvider).imports((service) => service.undoHoldings(widget.item.id)));
  }

  void _open(String id) => send(() async {
    final bytes = await ref.read(filesServiceProvider).readStatement(id);
    final isPdf = String.fromCharCodes(bytes.take(1024)).contains('%PDF-');
    await ref.read(phoneFilesProvider).open(PhoneFile('${widget.item.to}.${isPdf ? 'pdf' : 'csv'}', bytes));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final PastHoldingImport(:to, :account, :createdAt, :fileId, :canUndo) = widget.item;
    final day = Day(to).full(texts.localeName);
    return Padding(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 8, 8, 8),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(texts.untilDay(day), style: context.styles.titleSmall),
                Text(
                  texts.intoAccountOn(account, momentText(createdAt, texts.localeName)),
                  style: context.styles.bodySmall,
                ),
                FailureLine(failure),
              ],
            ),
          ),
          if (fileId != null)
            IconButton(
              tooltip: texts.openOriginalOf(day),
              onPressed: isBusy ? null : () => _open(fileId),
              icon: const Icon(LucideIcons.fileText, size: 18),
            ),
          if (canUndo)
            IconButton(
              tooltip: texts.undoUntil(day),
              onPressed: isBusy ? null : () => _undo(texts),
              icon: const Icon(LucideIcons.undo2, size: 18),
            ),
        ],
      ),
    );
  }
}
