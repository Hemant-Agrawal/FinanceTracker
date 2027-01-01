import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/import_parts.dart';
import 'package:richebutler/widgets/investment_place.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart'
    show Account, AccountHolds, CasScheme, DematInput, DematStatement, DematStatus;

/// The monthly CAS of NSDL or CDSL: what is held on one day, in all demat accounts and folios. Each goes into an
/// account of its own.
class DematImportPage extends StatefulWidget {
  const DematImportPage({required this.file, required this.rows, required this.statement, this.onImported, super.key});

  final PhoneFile file;
  final List<String> rows;
  final DematStatement statement;

  /// Called once all of its parts were imported.
  final Future<void> Function()? onImported;

  @override
  State<DematImportPage> createState() => _DematImportPageState();
}

class _DematImportPageState extends State<DematImportPage> {
  final _imported = <String?>{};

  /// Empty for the folios of funds.
  Future<void> _done(String? ending) async {
    _imported.add(ending);
    final DematStatement(:demats, :folios) = widget.statement;
    if (_imported.length == demats.length + (folios.count > 0 ? 1 : 0)) await widget.onImported?.call();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final DematImportPage(:file, :rows, :statement) = widget;
    return FormPage(
      title: file.name,
      action: texts.done,
      onSave: () => Navigator.of(context).pop(),
      children: [
        Text(texts.dematDay(Day(statement.date).full(texts.localeName)), style: context.styles.bodyMedium),
        if (statement.unread.isNotEmpty) Notice(texts.dematUnread(statement.unread.join(', '))),
        for (final part in statement.demats)
          _Part(
            title: part.ending.isEmpty ? texts.dematAccount : texts.dematEnding(part.ending),
            file: file,
            rows: rows,
            ending: part.ending,
            onImported: () => _done(part.ending),
            key: ValueKey(part.ending),
          ),
        if (statement.folios.count > 0)
          _Part(title: texts.folios, file: file, rows: rows, onImported: () => _done(null), key: const Key('folios')),
      ],
    );
  }
}

/// What the server says about one security or fund of a part.
typedef _Found = ({String name, String about, int? value, bool isWarning, Change? change});

class _Part extends ConsumerStatefulWidget {
  const _Part({
    required this.title,
    required this.file,
    required this.rows,
    required this.onImported,
    this.ending,
    super.key,
  });

  final String title;
  final PhoneFile file;
  final List<String> rows;

  /// Of the number of the demat account. Empty for the folios of funds.
  final String? ending;
  final Future<void> Function() onImported;

  @override
  ConsumerState<_Part> createState() => _PartState();
}

class _PartState extends ConsumerState<_Part> with Sending, AutomaticKeepAliveClientMixin {
  Account? _account;
  List<_Found>? _found;

  /// Funds are named by their place in the statement.
  List<int> _indexes = const [];
  ({String id, String text})? _done;

  /// What was imported has to stay when it is scrolled away.
  @override
  bool get wantKeepAlive => true;

  DematInput get _input => DematInput(
    accountId: _account!.placeId,
    newAccount: _account!.newPlace,
    rows: widget.rows,
    ending: widget.ending!,
  );

  List<Account> _places(Texts texts, List<Account>? accounts) => switch (widget.ending) {
    null => placesFor(ref, accounts, AccountHolds.fund, texts.kindFunds),
    '' => placesFor(ref, accounts, AccountHolds.stock, texts.stocksAccount),
    final ending => placesFor(ref, accounts, AccountHolds.stock, texts.dematNamed(ending)),
  };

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
    final texts = Texts.of(context);
    setState(() {
      _account = account;
      _found = null;
    });
    await send(() async {
      final service = ref.read(importServiceProvider);
      if (widget.ending != null) {
        final seen = await service.previewDemat(_input);
        _found = [
          for (final item in seen.items)
            (
              name: item.name,
              about: texts.unitsInStatement(fineText(item.units), dematStatus(texts, item)),
              value: item.value,
              isWarning: item.status == DematStatus.differs,
              change: switch (item.status) {
                DematStatus.new_ => Change.added,
                DematStatus.changed => Change.changed,
                _ => Change.same,
              },
            ),
        ];
      } else {
        final seen = await service.previewCas(account, widget.rows);
        _indexes = [
          for (final scheme in seen.schemes)
            if (scheme.problem == null) scheme.index,
        ];
        _found = [for (final scheme in seen.schemes) _fund(texts, scheme)];
      }
    });
  }

  static _Found _fund(Texts texts, CasScheme scheme) => (
    name: scheme.name,
    about:
        scheme.problem ??
        [
          texts.folioWith(scheme.folio, scheme.newEntries > 0 ? texts.newThing : texts.alreadyHere),
          if (scheme.after case final after?) ?unitsChange(texts, scheme.before, after),
        ].join('\n'),
    value: scheme.value,
    isWarning: scheme.problem != null,
    change: switch (scheme.after) {
      final after? when scheme.problem == null => changeOf(
        before: scheme.before,
        after: after,
        entries: scheme.newEntries,
      ),
      _ => null,
    },
  );

  Future<void> _import(Texts texts) => send(
    () => ref.read(changesProvider).imports((service) async {
      if (widget.ending != null) {
        final done = await service.importDemat(_input);
        _done = (
          id: done.id,
          text: done.count > 0
              ? texts.addedOrChanged(countOf(done.count, texts.holdingWord, texts.holdingsWord))
              : texts.onlyPrices,
        );
      } else {
        final done = await service.importCas(_account!, widget.rows, _indexes);
        _done = (id: done.id, text: texts.addedOrUpdated(countOf(done.funds, texts.fundWord, texts.fundsWord)));
      }
      await widget.onImported();
    }),
  );

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final texts = Texts.of(context);
    final isDemat = widget.ending != null;
    if (_done case final done?) {
      return Section(
        title: widget.title,
        children: [
          HoldingsDone(
            id: done.id,
            text: done.text,
            file: widget.file,
            onUndone: () => setState(() {
              _done = null;
              _found = null;
              _account = null;
            }),
          ),
        ],
      );
    }
    final found = _found;
    return Section(
      title: widget.title,
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: PlaceTile(
            label: texts.intoInvestment,
            place: _account,
            places: _places(texts, ref.watch(accountsProvider).value),
            isFixed: isBusy,
            onChosen: _look,
          ),
        ),
        // What cannot be imported, and everything from a server that does not say what is here already, has no title.
        for (final (change, title) in [
          (null, null),
          (Change.added, texts.newStatus),
          (Change.changed, texts.changedGroup),
          (Change.same, texts.unchangedGroup),
        ])
          if ([
                for (final item in found ?? const <_Found>[])
                  if (item.change == change) item,
              ]
              case final rows when rows.isNotEmpty) ...[
            if (title != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(Sizes.side, 8, Sizes.side, 4),
                child: Text('$title (${rows.length})', style: context.styles.titleSmall),
              ),
            for (final (:name, :about, :value, :isWarning, change: _) in rows)
              FoundRow(name: name, about: about, value: value, isWarning: isWarning),
          ],
        if (_account case final account?)
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                FailureLine(failure),
                if (found == null)
                  OutlinedButton(
                    onPressed: isBusy ? null : () => _look(account),
                    child: Text(isBusy ? texts.reading : texts.tryAgain),
                  )
                else
                  FilledButton(
                    onPressed: isBusy || (!isDemat && _indexes.isEmpty) ? null : () => _import(texts),
                    child: Text(isBusy ? texts.importing : texts.importWord),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
