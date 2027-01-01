import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/assistants_provider.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/access_choice.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/program_row.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show ApiAccess, NewApiKey, SpaceKind;

/// Keys for a person's own scripts and tools. AI assistants have a page of their own.
class ApiKeysPage extends ConsumerWidget {
  const ApiKeysPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final keys = ref.watch(apiKeysProvider);
    final list = keys.value;
    void add() => openForm<void>(context, const ApiKeyForm());
    return SectionPage(
      title: texts.apiKeys,
      subtitle: texts.apiKeysText,
      error: keys.hasValue ? keys.error : null,
      onRefresh: () => ref.refresh(apiKeysProvider.future),
      action: IconButton(tooltip: texts.newKey, icon: const Icon(LucideIcons.plus, size: 20), onPressed: add),
      children: [
        if (keys.hasError && list == null)
          Problem(text: failureText(texts, keys.error!), onRetry: () => ref.invalidate(apiKeysProvider))
        else if (list == null)
          const Skeleton(height: 120)
        else if (list.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.keyRound,
              title: texts.noKey,
              text: texts.noKeyText,
              action: FilledButton(onPressed: add, child: Text(texts.newKey)),
            ),
          )
        else
          Section(
            title: texts.keysWord,
            children: [
              for (final key in list)
                RemovableRow(
                  key: ValueKey(key.id),
                  name: key.name,
                  about: accessText(
                    texts,
                    may: key.access == ApiAccess.write ? texts.apiWrite : texts.apiRead,
                    spaces: key.spaces,
                    lastUsedAt: key.lastUsedAt,
                  ),
                  question: texts.removeKeyAsk(key.name),
                  onRemove: () => ref.read(changesProvider).assistants((service) => service.removeKey(key.id)),
                ),
            ],
          ),
        Text(texts.apiDescribed, style: context.styles.bodySmall),
        LinkButton(
          Uri.parse('${ref.watch(signedInProvider).address.origin}/api/v1/openapi.json'),
          label: '/api/v1/openapi.json',
        ),
      ],
    );
  }
}

/// Makes a key, then shows it this once.
class ApiKeyForm extends ConsumerStatefulWidget {
  const ApiKeyForm({super.key});

  @override
  ConsumerState<ApiKeyForm> createState() => _ApiKeyFormState();
}

class _ApiKeyFormState extends ConsumerState<ApiKeyForm> with Sending {
  final _name = TextEditingController();
  late final _spaces = ref.read(signedInProvider).me.spaces;
  late var _chosen = {
    for (final space in _spaces)
      if (space.kind == SpaceKind.private) space.id,
  };
  ApiAccess _access = ApiAccess.read;
  NewApiKey? _made;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _make(Texts texts) => send(() async {
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    if (_chosen.isEmpty) throw FormProblem(texts.chooseSpaceAtLeast);
    NewApiKey? made;
    await ref
        .read(changesProvider)
        .assistants(
          (service) async => made = await service.addKey(name: name, access: _access, spaceIds: _chosen.toList()),
        );
    if (mounted) setState(() => _made = made);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final made = _made;
    if (made != null) {
      return FormPage(
        title: texts.newKey,
        action: texts.done,
        onSave: () => Navigator.of(context).pop(),
        children: [
          Text(texts.copyKeyNow, style: context.styles.titleSmall),
          Text(texts.whoHasIt, style: context.styles.bodyMedium),
          CopyLine(label: texts.keyWord, value: made.token, hint: texts.keyGoes),
          CopyLine(label: texts.addressWord, value: made.url, hint: texts.apiStarts),
          CopyLine(
            label: texts.tryIt,
            value: 'curl -H "Authorization: Bearer ${made.token}" ${made.url}/accounts',
            hint: texts.runInTerminal,
          ),
        ],
      );
    }
    return FormPage(
      title: texts.newKey,
      action: texts.createKey,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _make(texts),
      children: [
        WordField(key: const Key('name'), label: texts.nameWord, controller: _name, example: texts.suchAsHome),
        ChoicePills<ApiAccess>(
          title: texts.mayDo,
          options: [(ApiAccess.read, texts.apiRead), (ApiAccess.write, texts.apiWrite)],
          chosen: _access,
          onChosen: (access) => setState(() => _access = access),
        ),
        if (_access == ApiAccess.write) Text(texts.changesAtOnce, style: context.styles.bodySmall),
        SpacesChoice(
          title: texts.whereWord,
          spaces: _spaces,
          chosen: _chosen,
          onChosen: (chosen) {
            _chosen = chosen;
            setState(() => failure = null);
          },
        ),
      ],
    );
  }
}
