import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/services/statement_target.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Account, NewStatementAccountInput, StatementAccountKind;

/// Asks which account a file is for, with what it looks like, and offers to make one that is not there yet.
class StatementAccountPage extends ConsumerStatefulWidget {
  const StatementAccountPage({required this.file, required this.accounts, this.found, super.key});

  final PhoneFile file;
  final List<Account> accounts;

  /// Empty for a picture.
  final Recognised? found;

  @override
  ConsumerState<StatementAccountPage> createState() => _StatementAccountPageState();
}

class _StatementAccountPageState extends ConsumerState<StatementAccountPage> with Sending {
  static const _fresh = '';

  /// Empty until something is chosen, and [_fresh] for a new one.
  late String? _id = widget.accounts.isEmpty ? _fresh : null;
  late final _name = TextEditingController(text: nameFor(widget.found));
  late var _kind = (widget.found?.isCard ?? false) ? StatementAccountKind.card : StatementAccountKind.bank;
  late final _spaces = editableSpaces(ref);
  late String? _spaceId = _spaces.firstOrNull?.id;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _continue(Texts texts) {
    final account = widget.accounts.where((account) => account.id == _id).firstOrNull;
    if (account != null) return Navigator.of(context).pop(StatementTarget.of(account));
    final navigator = Navigator.of(context);
    send(() async {
      final name = _name.text.trim();
      if (name.isEmpty) throw FormProblem(texts.nameMissing);
      if (widget.accounts.any((account) => account.spaceId == _spaceId && account.name == name)) {
        throw FormProblem(texts.nameTaken(name));
      }
      navigator.pop(StatementTarget.make(NewStatementAccountInput(spaceId: _spaceId!, name: name, kind: _kind)));
    });
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final found = widget.found;
    final what = found?.bank == null ? null : [found!.bank, ...found.endings.take(1)].join(' ');
    final isNew = _id == _fresh;
    return FormPage(
      title: texts.whichAccountFor,
      action: texts.continueAction,
      failure: failure,
      onSave: _id == null || (isNew && _spaceId == null) ? null : () => _continue(texts),
      children: [
        Text(
          what == null
              ? widget.file.name
              : '${widget.file.name}: ${(found!.isCard ?? false) ? texts.looksLikeCard(what) : texts.looksLike(what)}',
          style: context.styles.titleSmall,
        ),
        if (widget.accounts.isNotEmpty)
          OptionTile<String?>(
            icon: IconTile(icon: isNew ? LucideIcons.plus : LucideIcons.landmark, tint: 0),
            label: texts.account,
            chosen: _id,
            options: [
              if (_id == null) (null, texts.chooseTheAccount),
              (_fresh, texts.createAccount),
              for (final account in widget.accounts) (account.id, account.name),
            ],
            onChosen: (id) => setState(() {
              _id = id;
              failure = null;
            }),
          ),
        if (isNew) ...[
          Text(texts.accountNotHere, style: context.styles.bodyMedium),
          WordField(label: texts.nameWord, controller: _name, hint: texts.nameFinds),
          ChoicePills<StatementAccountKind>(
            title: texts.kindLabel,
            options: [(StatementAccountKind.bank, texts.kindBank), (StatementAccountKind.card, texts.kindCard)],
            chosen: _kind,
            onChosen: (kind) => setState(() => _kind = kind),
          ),
          if (_spaces.length > 1)
            SpaceTile(
              label: texts.space,
              spaces: _spaces,
              chosen: _spaceId!,
              onChosen: (id) => setState(() => _spaceId = id),
            ),
        ] else
          Text(texts.findNextTime, style: context.styles.bodySmall),
      ],
    );
  }
}
