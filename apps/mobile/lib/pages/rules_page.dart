import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/sorting_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show CategoryKind, EntryType, Rule, RuleInput, SpaceKind, SpaceRole;

/// What always goes into the same category, for statements and bank messages.
class RulesPage extends ConsumerWidget {
  const RulesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final rules = ref.watch(rulesProvider);
    final list = rules.value;
    final canAdd = editableSpaces(ref).isNotEmpty;
    void add() => openForm<void>(context, const RuleForm());
    return SectionPage(
      title: texts.rules,
      subtitle: texts.rulesText,
      error: rules.hasValue ? rules.error : null,
      onRefresh: () => ref.refresh(rulesProvider.future),
      action: canAdd
          ? IconButton(tooltip: texts.addRule, icon: const Icon(LucideIcons.plus, size: 20), onPressed: add)
          : null,
      children: [
        if (rules.hasError && list == null)
          Problem(text: failureText(texts, rules.error!), onRetry: () => ref.invalidate(rulesProvider))
        else if (list == null)
          const Skeleton(height: 160)
        else if (list.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.wandSparkles,
              title: texts.rulesEmpty,
              text: texts.rulesEmptyText,
              action: canAdd ? FilledButton(onPressed: add, child: Text(texts.addRule)) : null,
            ),
          )
        else
          for (final space in ref.watch(signedInProvider).me.spaces)
            if (list.where((rule) => rule.spaceId == space.id).toList() case final own when own.isNotEmpty)
              Section(
                title: space.kind == SpaceKind.private ? texts.justYou : space.name,
                children: [
                  for (final rule in own)
                    _RuleRow(rule, canEdit: space.role != SpaceRole.viewer, key: ValueKey(rule.id)),
                ],
              ),
      ],
    );
  }
}

class _RuleRow extends ConsumerStatefulWidget {
  const _RuleRow(this.rule, {required this.canEdit, super.key});

  final Rule rule;
  final bool canEdit;

  @override
  ConsumerState<_RuleRow> createState() => _RuleRowState();
}

class _RuleRowState extends ConsumerState<_RuleRow> with Sending {
  String? _note;

  Future<void> _sortOlder(Texts texts) => send(() async {
    setState(() => _note = null);
    final Rule(:id, :category) = widget.rule;
    final count = await ref.read(sortingServiceProvider).tryRule(id);
    if (!mounted) return;
    if (count == 0) return setState(() => _note = texts.ruleNothing);
    String many(int count) => count == 1 ? texts.oneOlder : texts.manyOlder('$count');
    final isSure = await confirm(
      context,
      title: texts.ruleChangeAsk(many(count), categoryTitle(texts, category)),
      action: texts.sortOlder,
    );
    if (!isSure || !mounted) return;
    var changed = 0;
    await ref.read(changesProvider).sorting((service) async => changed = await service.applyRule(id));
    if (mounted) setState(() => _note = texts.ruleChanged(many(changed)));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final Rule(:id, :text, :kind, :category, :rename, :spaceId) = widget.rule;
    final title = categoryTitle(texts, category);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          CategoryIcon(name: category, spaceId: spaceId),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('“$text”', style: context.styles.titleSmall),
                Text(
                  (kind == CategoryKind.income ? texts.ruleIn(title) : texts.ruleOut(title)) +
                      (rename == null ? '' : texts.ruleRenames(rename)),
                  style: context.styles.bodySmall,
                ),
                if (_note != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Semantics(liveRegion: true, child: Text(_note!, style: context.styles.bodyMedium)),
                  ),
                FailureLine(failure),
                if (widget.canEdit)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        OutlinedButton(
                          onPressed: isBusy ? null : () => _sortOlder(texts),
                          child: Text(texts.sortOlder),
                        ),
                        OutlinedButton(
                          onPressed: isBusy
                              ? null
                              : () =>
                                    send(() => ref.read(changesProvider).sorting((service) => service.removeRule(id))),
                          child: Text(texts.delete, semanticsLabel: texts.deleteRuleFor(text)),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class RuleForm extends ConsumerStatefulWidget {
  const RuleForm({super.key});

  @override
  ConsumerState<RuleForm> createState() => _RuleFormState();
}

class _RuleFormState extends ConsumerState<RuleForm> with Sending {
  final _text = TextEditingController();
  final _rename = TextEditingController();
  late final _spaces = editableSpaces(ref);
  late String _spaceId = _spaces.first.id;
  CategoryKind _kind = CategoryKind.expense;
  String? _category;

  @override
  void dispose() {
    _text.dispose();
    _rename.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) => sendAndClose(() {
    final category = _category ?? (throw FormProblem(texts.chooseCategory));
    final rename = _rename.text.trim();
    final rule = RuleInput(
      spaceId: _spaceId,
      kind: _kind,
      // The server says what is too short.
      text: _text.text.trim(),
      category: category,
      rename: rename.isEmpty ? null : rename,
    );
    return ref.read(changesProvider).sorting((service) => service.addRule(rule));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.addRule,
      action: texts.addRule,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        ChoicePills<CategoryKind>(
          title: texts.forWhat,
          options: [(CategoryKind.expense, texts.moneyOut), (CategoryKind.income, texts.moneyIn)],
          chosen: _kind,
          onChosen: (kind) => setState(() {
            _kind = kind;
            _category = null;
          }),
        ),
        WordField(
          key: const Key('text'),
          label: texts.whenItSays,
          controller: _text,
          maxLength: 100,
          example: texts.kumarStores,
          hint: texts.whenItSaysHint,
        ),
        CategoryTile(
          spaceId: _spaceId,
          type: _kind == CategoryKind.income ? EntryType.income : EntryType.expense,
          chosen: _category,
          onChosen: (category) => setState(() => _category = category),
        ),
        WordField(
          key: const Key('rename'),
          label: texts.ruleName,
          controller: _rename,
          maxLength: 200,
          example: texts.vegetables,
        ),
        if (_spaces.length > 1)
          SpaceTile(
            label: texts.space,
            spaces: _spaces,
            chosen: _spaceId,
            onChosen: (id) => setState(() {
              _spaceId = id;
              // Each space has categories of its own.
              _category = null;
            }),
          ),
      ],
    );
  }
}
