import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/import_columns.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/import_choices.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/services/statement_target.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, ForeignAmount, ImportInput, ImportPreview, ImportResult, ImportRow, StatementMapping;

/// How someone leaves the rows of a statement.
sealed class ReviewEnd {
  const ReviewEnd();
}

class Imported extends ReviewEnd {
  const Imported(this.result);

  final ImportResult result;
}

/// They want the file read again, by AI or for another account.
class ReadByAi extends ReviewEnd {
  const ReadByAi();
}

class OtherAccount extends ReviewEnd {
  const OtherAccount();
}

/// The rows of a statement before anything is saved: which are new, and where each goes.
class ImportReviewPage extends ConsumerStatefulWidget {
  const ImportReviewPage({
    required this.file,
    required this.statement,
    required this.account,
    required this.accounts,
    required this.hasAi,
    super.key,
  });

  final PhoneFile file;
  final OpenedStatement statement;
  final StatementTarget account;

  /// Everything someone can change, to move money to.
  final List<Account> accounts;
  final bool hasAi;

  @override
  ConsumerState<ImportReviewPage> createState() => _ImportReviewPageState();
}

class _ImportReviewPageState extends ConsumerState<ImportReviewPage> with Sending {
  ImportChoices? _choices;

  /// The latest columns, also when the file could not be read with them.
  StatementMapping? _mapping;
  bool _isOutdated = true;
  bool _keepsBalance = true;
  bool _showsBefore = false;
  bool _keepsFile = false;

  /// Typed for a new account when the statement prints no balance.
  String _endText = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _look());
  }

  Future<void> _look() async {
    if (!mounted) return;
    setState(() => _isOutdated = true);
    await send(() async {
      final seen = await ref.read(importServiceProvider).preview(widget.account, widget.statement.text, _mapping);
      if (!mounted) return;
      setState(() {
        _choices = ImportChoices.of(seen);
        _mapping = seen.mapping;
        _isOutdated = false;
      });
    });
  }

  Future<void> _changeColumns(ImportPreview preview) async {
    final mapping = await openForm<StatementMapping>(
      context,
      ImportColumnsPage(preview: preview, mapping: _mapping ?? preview.mapping),
    );
    if (mapping == null || !mounted) return;
    _mapping = mapping;
    await _look();
  }

  Future<void> _import(ImportChoices choices) async {
    final navigator = Navigator.of(context);
    ImportResult? result;
    final isDone = await send(
      () => ref.read(changesProvider).imports((service) async {
        result = await service.run(
          ImportInput(
            accountId: widget.account.id,
            newAccount: widget.account.endingWith(_end(choices.preview)),
            text: widget.statement.text,
            mapping: choices.preview.mapping,
            fileName: widget.file.name,
            keepBalance: _keepsBalance,
            choices: choices.toInput(),
          ),
        );
      }),
    );
    if (isDone && mounted) navigator.pop<ReviewEnd>(Imported(result!));
  }

  bool _asksEnd(ImportPreview preview) => widget.account.made != null && preview.check == null;

  /// For a card, people type what they owe as a plain number. Empty when they typed nothing, or no number.
  int? _end(ImportPreview preview) {
    final typed = _asksEnd(preview) ? parseMoney(_endText) : null;
    return typed == null || !widget.account.isCard ? typed : -typed;
  }

  bool _isEndWrong(ImportPreview preview) =>
      _asksEnd(preview) && _endText.trim().isNotEmpty && parseMoney(_endText) == null;

  ForeignAmount? _foreign(int amount) {
    final currency = _choices!.preview.currency;
    return currency.currency == rupee
        ? null
        : ForeignAmount(currency: currency.currency, decimals: currency.decimals, amount: amount);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final choices = _choices;
    final rows = choices == null ? const <ImportRow>[] : (_showsBefore ? choices.cameBefore : choices.open).toList();
    final top = _top(texts, choices);
    return Scaffold(
      appBar: AppBar(leading: const CloseButton(), title: BarTitle(widget.file.name)),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: SafeArea(
              top: false,
              bottom: false,
              child: Align(
                alignment: Alignment.topCenter,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 560),
                  // A year has hundreds of rows, and each is only made once it is in sight.
                  child: ListView.builder(
                    padding: const EdgeInsets.all(Sizes.side),
                    itemCount: top.length + rows.length,
                    itemBuilder: (_, index) => Padding(
                      padding: const EdgeInsets.only(bottom: Sizes.gap),
                      child: index < top.length
                          ? top[index]
                          : _Row(
                              rows[index - top.length],
                              choices: choices!,
                              foreign: _foreign(rows[index - top.length].amount),
                              account: widget.account,
                              accounts: widget.accounts,
                              onChanged: (next) => setState(() => _choices = next),
                              key: ValueKey(rows[index - top.length].line),
                            ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (choices != null && choices.open.isNotEmpty) _bottom(texts, choices),
        ],
      ),
    );
  }

  Widget _bottom(Texts texts, ImportChoices choices) {
    final count = choices.included.length;
    return Material(
      color: context.colors.surface,
      child: SafeArea(
        top: false,
        minimum: const EdgeInsets.all(Sizes.gap),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FailureLine(failure),
            FilledButton(
              onPressed: isBusy || _isOutdated || count == 0 || _isEndWrong(choices.preview)
                  ? null
                  : () => _import(choices),
              child: Text(isBusy && !_isOutdated ? texts.importing : texts.importRows(rowsText(texts, count))),
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _top(Texts texts, ImportChoices? choices) {
    final statement = widget.statement;
    final colors = context.colors;
    final preview = choices?.preview;
    return [
      ChoiceTile(
        icon: const IconTile(icon: LucideIcons.landmark, tint: 0),
        label: texts.account,
        value: widget.account.name,
        onTap: isBusy ? null : () => Navigator.of(context).pop<ReviewEnd>(const OtherAccount()),
      ),
      if (_noticeText(texts, statement) case final text?)
        Notice(
          text,
          action: widget.hasAi && statement.by != ReadBy.ai
              ? TextButton(
                  onPressed: isBusy ? null : () => Navigator.of(context).pop<ReviewEnd>(const ReadByAi()),
                  child: Text(texts.readWithAiInstead),
                )
              : null,
        ),
      if (preview == null)
        failure == null ? const Skeleton(height: 240) : Problem(text: failureText(texts, failure!), onRetry: _look)
      else ...[
        ChoiceTile(
          icon: const IconTile(icon: LucideIcons.columns3, tint: 0),
          label: texts.columnsLook,
          value: texts.columnsText,
          onTap: isBusy ? null : () => _changeColumns(preview),
        ),
        // With rows to import, the bar at the bottom says it.
        if (choices!.open.isEmpty) FailureLine(failure),
        if (preview.rows.isEmpty)
          Panel(
            child: Message(icon: LucideIcons.triangleAlert, title: texts.noRowsFound, text: texts.noRowsText),
          )
        else ...[
          _summary(texts, choices),
          if (choices.open.isEmpty)
            Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 8,
                children: [
                  Text(texts.everythingThere, style: context.styles.titleSmall),
                  // Such as one from the time when originals were not kept.
                  if (_keepsFile)
                    KeepFile(widget.file, accountId: widget.account.id!)
                  else
                    OutlinedButton(onPressed: () => setState(() => _keepsFile = true), child: Text(texts.keepOriginal)),
                ],
              ),
            )
          else ...[
            if (choices.cameBefore.isNotEmpty)
              ChoicePills<bool>(
                options: [(false, texts.toCheck), (true, texts.cameBefore)],
                chosen: _showsBefore,
                onChosen: (isBefore) => setState(() => _showsBefore = isBefore),
              ),
            if (!_showsBefore)
              CheckboxListTile(
                value: choices.included.length == choices.open.length,
                onChanged: (value) =>
                    setState(() => _choices = choices.include(choices.open, isIncluded: value ?? false)),
                contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                controlAffinity: ListTileControlAffinity.leading,
                activeColor: colors.accent,
                title: Text(texts.allRows, style: context.styles.titleSmall),
              ),
          ],
        ],
      ],
    ];
  }

  String? _noticeText(Texts texts, OpenedStatement statement) {
    final doubts = statement.doubts;
    final days = daysText(texts, doubts);
    return switch (statement.by) {
      ReadBy.ai => [
        texts.byAiText,
        if (statement.leftOut > 0) texts.madeNoSense(rowsText(texts, statement.leftOut)),
        if (doubts.isNotEmpty) texts.lookTwice(days),
      ].map((text) => text.trim()).join(' '),
      ReadBy.scan => texts.fromPicture(
        !statement.hasBalance
            ? texts.pictureNoBalance
            : doubts.isEmpty
            ? texts.pictureFits
            : texts.pictureDiffers(days),
      ),
      ReadBy.app => doubts.isEmpty ? null : texts.pdfDiffers(days),
    };
  }

  /// That the import makes the account too, and with which balance.
  List<Widget> _newAccount(Texts texts, ImportChoices choices) {
    final preview = choices.preview;
    final check = preview.check;
    final balance = check?.bank ?? _end(preview) ?? choices.added.fold<int>(0, (sum, row) => sum + row.amount);
    final last = Day(preview.rows.map((row) => row.date).reduce((a, b) => a.compareTo(b) > 0 ? a : b))
        .full(texts.localeName);
    return [
      const Divider(height: 1),
      Padding(
        padding: const EdgeInsets.all(Sizes.side),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 12,
          children: [
            AmountText(
              (show) => [
                texts.makesAccount(widget.account.name, show(balance)),
                if (check != null) texts.balanceOnStatement(Day(check.date).full(texts.localeName)),
              ].join(' '),
              style: context.styles.bodyMedium,
            ),
            if (_asksEnd(preview)) ...[
              NumberField(
                key: const Key('end'),
                label: widget.account.isCard ? texts.owedOnEnd(last) : texts.balanceOn(last),
                text: _endText,
                sign: '₹',
                hint: Text(texts.balanceNotPrinted, style: context.styles.bodySmall),
                onChanged: (text) => setState(() => _endText = text),
              ),
              if (_isEndWrong(preview)) FailureLine(FormProblem(texts.balanceInvalid)),
            ],
          ],
        ),
      ),
    ];
  }

  Widget _summary(Texts texts, ImportChoices choices) {
    final preview = choices.preview;
    final before = choices.cameBefore.length;
    final older = choices.added.where((row) => row.beforeBalance).length;
    final check = choices.check(keepsBalance: _keepsBalance);
    final account = widget.account.account;
    final now = account?.foreign?.amount ?? account?.balance ?? 0;
    // With the balance kept, older rows are already part of it.
    final moved = choices.added.fold(0, (sum, row) => sum + (_keepsBalance && row.beforeBalance ? 0 : row.amount));
    return Panel(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(texts.rowsToCheck(rowsText(texts, choices.open.length)), style: context.styles.titleSmall),
                if (before > 0)
                  Text(texts.rowsCameBefore(rowsText(texts, before)).trim(), style: context.styles.bodyMedium),
                if (preview.leftOut > 0)
                  Text(
                    texts.linesLeftOut(
                      groupDigits('${preview.leftOut}'),
                      preview.leftOut == 1 ? texts.lineWord : texts.linesWord,
                    ),
                    style: context.styles.bodyMedium,
                  ),
              ],
            ),
          ),
          if (widget.account.made != null)
            ..._newAccount(texts, choices)
          else if (choices.added.isNotEmpty) ...[
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: AmountText(
                foreign: _foreign,
                (show) => texts.balanceAfter(widget.account.name, show(now), show(now + moved)),
                style: context.styles.bodyMedium,
              ),
            ),
          ],
          if (older > 0 && widget.account.made == null) ...[
            const Divider(height: 1),
            SwitchListTile(
              value: _keepsBalance,
              onChanged: (value) => setState(() => _keepsBalance = value),
              title: Text(texts.keepBalance, style: context.styles.titleSmall),
              subtitle: Text(
                texts.keepBalanceText(
                  widget.account.name,
                  Day(preview.balanceDate).full(texts.localeName),
                  rowsText(texts, older),
                  older == 1 ? texts.isWord : texts.areWord,
                ),
                style: context.styles.bodySmall,
              ),
            ),
          ],
          if (check != null && widget.account.made == null) ...[
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 8,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: check.app == check.bank
                        ? Icon(LucideIcons.circleCheck, size: 16, color: context.colors.gain)
                        : Icon(LucideIcons.triangleAlert, size: 16, color: context.colors.due),
                  ),
                  Expanded(
                    child: AmountText(
                      foreign: _foreign,
                      (show) => [
                        if (check.app == check.bank) texts.matchesBank.trim() else texts.differsFromBank.trim(),
                        texts.statementSays(Day(check.date).full(texts.localeName), show(check.bank)),
                        if (check.app != check.bank) texts.appWouldHave(show(check.app)),
                      ].join(' ').replaceFirst(RegExp(r'\.?$'), '.'),
                      style: context.styles.bodyMedium,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _Row extends ConsumerWidget {
  const _Row(
    this.row, {
    required this.choices,
    required this.foreign,
    required this.account,
    required this.accounts,
    required this.onChanged,
    super.key,
  });

  final ImportRow row;
  final ImportChoices choices;
  final ForeignAmount? foreign;
  final StatementTarget account;
  final List<Account> accounts;
  final ValueChanged<ImportChoices> onChanged;

  Widget _accountIcon(Texts texts, Account? account) {
    final look = account == null ? null : lookOf(texts, account);
    return IconTile(icon: look?.icon ?? LucideIcons.arrowLeftRight, tint: look?.tint ?? 5);
  }

  String _sameText(Texts texts) =>
      texts.sameEntry(row.similar!.description, Day(row.similar!.date).full(texts.localeName));

  Future<void> _choose(BuildContext context, WidgetRef ref, Texts texts, RowTarget chosen) async {
    final categories = ref.read(categoriesProvider(account.spaceId)).value;
    final names = row.amount > 0 ? categories?.income : categories?.expense;
    final moved = row.amount > 0 ? texts.movedFrom : texts.movedTo;
    final target = await chooseFrom<RowTarget>(
      context,
      title: texts.categoryOrPlace,
      chosen: chosen,
      choices: [
        if (row.similar != null)
          Choice(
            value: const SameEntry(),
            icon: const IconTile(icon: LucideIcons.copyCheck, tint: 0),
            title: _sameText(texts),
          ),
        for (final name in {...?names, if (chosen case IntoCategory(:final name)) name})
          Choice(
            value: IntoCategory(name),
            icon: CategoryIcon(name: name, spaceId: account.spaceId),
            title: categoryTitle(texts, name),
          ),
        for (final other in accounts)
          // Between two currencies both amounts are needed, and a statement only has one.
          if (other.id != account.id && other.spaceId == account.spaceId && other.foreign?.currency == account.currency)
            Choice(value: IntoAccount(other.id), icon: _accountIcon(texts, other), title: other.name, about: moved),
      ],
    );
    if (target != null) onChanged(choices.choose(row, target));
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final choice = choices[row];
    final date = Day(row.date).full(texts.localeName);
    // Asked for with the first row, so the list is there when someone opens it.
    ref.watch(categoriesProvider(account.spaceId));
    final body = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        WithEnd(
          end: Amount(
            row.amount,
            foreign: foreign,
            format: AmountFormat.signed,
            style: context.styles.titleSmall!.copyWith(color: row.amount > 0 ? colors.gain : colors.loss),
          ),
          child: Text(row.description, style: context.styles.titleSmall),
        ),
        Text('$date, ${row.bankText}', style: context.styles.bodySmall, maxLines: 2, overflow: TextOverflow.ellipsis),
      ],
    );
    if (choice == null) return Panel(child: body);
    final (icon, label) = switch (choice.target) {
      SameEntry() => (const IconTile(icon: LucideIcons.copyCheck, tint: 0), _sameText(texts)),
      IntoCategory(:final name) => (
        CategoryIcon(name: name, spaceId: account.spaceId) as Widget,
        categoryTitle(texts, name),
      ),
      IntoAccount(:final id) => () {
        final other = accounts.where((account) => account.id == id).firstOrNull;
        final moved = row.amount > 0 ? texts.movedFrom : texts.movedTo;
        return (_accountIcon(texts, other), '$moved ${other?.name ?? ''}');
      }(),
    };
    final needsLook = choices.needsLook(row);
    return Panel(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          MergeSemantics(
            child: InkWell(
              onTap: () => onChanged(choices.include([row], isIncluded: !choice.isIncluded)),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(4, 10, Sizes.side, 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Checkbox(
                      value: choice.isIncluded,
                      semanticLabel: texts.importNamed(row.description, date),
                      onChanged: (value) => onChanged(choices.include([row], isIncluded: value ?? false)),
                    ),
                    Expanded(child: body),
                  ],
                ),
              ),
            ),
          ),
          if (choice.isIncluded)
            InkWell(
              onTap: () => _choose(context, ref, texts, choice.target),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(Sizes.side, 6, Sizes.side, 10),
                child: Row(
                  spacing: 12,
                  children: [
                    icon,
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(label, style: context.styles.bodyMedium),
                          if (needsLook)
                            Text(texts.goesToReview, style: context.styles.bodySmall!.copyWith(color: colors.due)),
                        ],
                      ),
                    ),
                    Icon(LucideIcons.chevronDown, size: 16, color: colors.muted),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
