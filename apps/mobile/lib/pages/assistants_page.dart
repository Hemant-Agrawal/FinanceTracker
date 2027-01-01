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
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/program_row.dart';
import 'package:richebutler/widgets/request_card.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show AiAccess, AiRequest, AiRequestStatus, NewAiConnection, SpaceKind;

/// What an assistant may do, from least to most.
List<(AiAccess, String, String)> _accesses(Texts texts) => [
  (AiAccess.read, texts.aiRead, texts.aiReadText),
  (AiAccess.propose, texts.aiPropose, texts.aiProposeText),
  (AiAccess.mixed, texts.aiMixed, texts.aiMixedText),
];

/// The AI assistants someone connected, and the changes they ask for.
class AssistantsPage extends ConsumerWidget {
  const AssistantsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final connections = ref.watch(assistantsProvider);
    final requests = ref.watch(aiRequestsProvider);
    final all = requests.value ?? const <AiRequest>[];
    final waiting = all.where((request) => request.status == AiRequestStatus.pending).toList();
    final past = all.where((request) => request.status != AiRequestStatus.pending).toList();
    final isReady = connections.hasValue && requests.hasValue;
    final error = connections.error ?? requests.error;
    void connect() => openForm<void>(context, const ConnectAssistantForm());
    return SectionPage(
      title: texts.aiAssistants,
      error: isReady ? error : null,
      onRefresh: () {
        ref.invalidate(assistantsProvider);
        return ref.refresh(aiRequestsProvider.future);
      },
      action: IconButton(
        tooltip: texts.connectAssistant,
        icon: const Icon(LucideIcons.plus, size: 20),
        onPressed: connect,
      ),
      children: [
        if (!isReady)
          error == null
              ? const Skeleton(height: 240)
              : Problem(
                  text: failureText(texts, error),
                  onRetry: () => ref
                    ..invalidate(assistantsProvider)
                    ..invalidate(aiRequestsProvider),
                )
        else ...[
          Section(
            title: texts.waitingForYou,
            children: [
              if (waiting.isEmpty)
                Message(icon: LucideIcons.circleCheck, title: texts.nothingWaiting, text: texts.nothingWaitingText),
              for (final request in waiting) RequestCard(request, key: ValueKey(request.id)),
            ],
          ),
          Section(
            title: texts.connected,
            children: [
              if (connections.requireValue.isEmpty)
                Message(
                  icon: LucideIcons.sparkles,
                  title: texts.noAssistant,
                  text: texts.noAssistantText,
                  action: FilledButton(onPressed: connect, child: Text(texts.connectAssistant)),
                ),
              for (final item in connections.requireValue)
                RemovableRow(
                  key: ValueKey(item.id),
                  name: item.name,
                  about: accessText(
                    texts,
                    may: _accesses(texts).where((access) => access.$1 == item.access).firstOrNull?.$2 ?? '–',
                    spaces: item.spaces,
                    lastUsedAt: item.lastUsedAt,
                  ),
                  action: texts.disconnect,
                  actionLabel: texts.disconnectNamed(item.name),
                  question: texts.disconnectAssistantAsk(item.name),
                  onRemove: () => ref.read(changesProvider).assistants((service) => service.disconnect(item.id)),
                ),
            ],
          ),
          if (past.isNotEmpty)
            Section(
              title: texts.last30Days,
              children: [for (final request in past) RequestCard(request, key: ValueKey(request.id))],
            ),
        ],
      ],
    );
  }
}

/// Lets an assistant in, then says how it connects.
class ConnectAssistantForm extends ConsumerStatefulWidget {
  const ConnectAssistantForm({super.key});

  @override
  ConsumerState<ConnectAssistantForm> createState() => _ConnectAssistantFormState();
}

class _ConnectAssistantFormState extends ConsumerState<ConnectAssistantForm> with Sending {
  final _name = TextEditingController(text: 'Claude');
  late final _spaces = ref.read(signedInProvider).me.spaces;
  late var _chosen = {
    for (final space in _spaces)
      if (space.kind == SpaceKind.private) space.id,
  };
  AiAccess _access = AiAccess.read;
  NewAiConnection? _made;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _connect(Texts texts) => send(() async {
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    if (_chosen.isEmpty) throw FormProblem(texts.chooseSpaceAtLeast);
    NewAiConnection? made;
    await ref
        .read(changesProvider)
        .assistants(
          (service) async => made = await service.connect(name: name, access: _access, spaceIds: _chosen.toList()),
        );
    if (mounted) setState(() => _made = made);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (_made case final made?) return _Connected(made);
    return FormPage(
      title: texts.connectAssistant,
      action: texts.createConnection,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _connect(texts),
      children: [
        WordField(key: const Key('name'), label: texts.nameWord, controller: _name),
        Section(
          title: texts.mayDo,
          children: [
            RadioGroup<AiAccess>(
              groupValue: _access,
              onChanged: (access) => setState(() => _access = access ?? _access),
              child: Column(
                children: [
                  for (final (access, label, text) in _accesses(texts))
                    RadioListTile(
                      value: access,
                      title: Text(label, style: context.styles.titleSmall),
                      subtitle: Text(text, style: context.styles.bodySmall),
                    ),
                ],
              ),
            ),
          ],
        ),
        SpacesChoice(
          title: texts.maySee,
          spaces: _spaces,
          chosen: _chosen,
          onChosen: (chosen) {
            _chosen = chosen;
            setState(() => failure = null);
          },
        ),
        Text(texts.aiCompany, style: context.styles.bodySmall),
      ],
    );
  }
}

class _Connected extends StatelessWidget {
  const _Connected(this.made);

  final NewAiConnection made;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final header = 'Bearer ${made.token}';
    return FormPage(
      title: texts.connectAssistant,
      action: texts.done,
      onSave: () => Navigator.of(context).pop(),
      children: [
        Text(texts.copyAccessKey, style: context.styles.titleSmall),
        Text(texts.whoHasIt, style: context.styles.bodyMedium),
        CopyLine(label: texts.addressWord, value: made.url, hint: texts.mcpUrl),
        CopyLine(label: texts.accessKey, value: header, hint: texts.accessKeyText),
        Text(texts.inClaudeApp, style: context.styles.titleSmall),
        // Claude comes from the internet, so an address at home is of no use to it.
        if (made.url.startsWith('https://'))
          for (final (index, step) in [texts.claudeStep1, texts.claudeStep2, texts.claudeStep3].indexed)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                Text('${index + 1}.', style: context.styles.bodyMedium),
                Expanded(child: Text(step, style: context.styles.bodyMedium)),
              ],
            )
        else
          Text(texts.claudeNeedsHttps, style: context.styles.bodyMedium),
        CopyLine(
          label: texts.inClaudeCode,
          value: 'claude mcp add --transport http richebutler ${made.url} --header "Authorization: $header"',
          hint: texts.runInTerminal,
        ),
      ],
    );
  }
}
