import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/services/statement_target.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show AiReader;

/// Shows exactly what would be sent and to whom, and sends it only after a tap. Closes with what was read.
class AiReadingPage extends ConsumerStatefulWidget {
  const AiReadingPage({
    required this.file,
    required this.password,
    required this.account,
    required this.model,
    super.key,
  });

  final PhoneFile file;
  final String password;
  final StatementTarget account;
  final AiReader model;

  @override
  ConsumerState<AiReadingPage> createState() => _AiReadingPageState();
}

class _AiReadingPageState extends ConsumerState<AiReadingPage> with Sending {
  final _text = TextEditingController();
  AiContent? _content;
  Object? _unopened;
  AiReading? _reading;
  (int, int)? _progress;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _open());
  }

  @override
  void dispose() {
    _reading?.stop();
    _text.dispose();
    super.dispose();
  }

  Future<void> _open() async {
    if (!mounted) return;
    final language = Texts.of(context).localeName;
    setState(() => _unopened = null);
    try {
      final content = await ref.read(statementOpenerProvider(language)).contentOf(widget.file, widget.password);
      if (!mounted) return;
      _text.text = content.text ?? '';
      setState(() => _content = content);
    } on Exception catch (failure) {
      if (mounted) setState(() => _unopened = failure);
    }
  }

  Future<void> _send(Texts texts) async {
    final content = _content!;
    final reading = _reading ??= AiReading(
      ref.read(fileReaderProvider(texts.localeName)),
      ref.read(importServiceProvider),
      into: widget.account,
      model: widget.model,
    );
    final navigator = Navigator.of(context);
    OpenedStatement? read;
    final isRead = await send(() async {
      if (content.pictures.isEmpty && _text.text.trim().isEmpty) throw FormProblem(texts.nothingToRead);
      read = await reading.read(AiContent(text: _text.text, pictures: content.pictures), (done, all) {
        if (mounted) setState(() => _progress = (done, all));
      });
      if (read == null) throw FormProblem(texts.noneInFile);
    });
    if (!mounted) return;
    setState(() => _progress = null);
    if (isRead) navigator.pop(read);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    // Stays while this page is open, with the file in it.
    ref.watch(statementOpenerProvider(texts.localeName));
    final AiReader(:host, :model, :isLocal) = widget.model;
    final content = _content;
    final progress = _progress;
    return FormPage(
      title: texts.readNamedWithAi(widget.file.name),
      action: failure == null ? texts.sendAndRead : texts.tryAgain,
      busyText: texts.reading,
      isBusy: isBusy,
      failure: failure,
      onSave: content == null ? null : () => _send(texts),
      children: [
        Text(
          texts.nothingBefore(isLocal ? texts.aiNearby(model, host) : texts.aiOutside(host, model)),
          style: context.styles.bodyLarge,
        ),
        if (progress != null)
          Semantics(
            liveRegion: true,
            child: Text(
              progress.$2 == 1 ? texts.readingMinute : texts.readParts('${progress.$1}', '${progress.$2}'),
              style: context.styles.titleSmall,
            ),
          ),
        if (_unopened case final problem?)
          Problem(text: failureText(texts, problem), onRetry: _open)
        else if (content == null)
          const Skeleton(height: 240)
        else if (content.pictures.isEmpty) ...[
          Text(texts.textIsSent, style: context.styles.titleSmall),
          TextField(
            key: const Key('text'),
            controller: _text,
            enabled: !isBusy,
            minLines: 8,
            maxLines: 16,
            autocorrect: false,
            enableSuggestions: false,
            enableIMEPersonalizedLearning: false,
            style: context.styles.bodySmall!.copyWith(fontFamily: 'monospace'),
          ),
          Text(texts.textIsSentHint, style: context.styles.bodySmall),
        ] else ...[
          Text(
            content.pictures.length == 1 ? texts.pictureIsSent : texts.picturesAreSent,
            style: context.styles.titleSmall,
          ),
          for (final (index, picture) in content.pictures.indexed)
            _SentPicture(picture, label: texts.pageNumber('${index + 1}'), key: ValueKey(index)),
          Text(texts.picturesHint, style: context.styles.bodySmall),
        ],
      ],
    );
  }
}

class _SentPicture extends StatefulWidget {
  const _SentPicture(this.picture, {required this.label, super.key});

  final String picture;
  final String label;

  @override
  State<_SentPicture> createState() => _SentPictureState();
}

class _SentPictureState extends State<_SentPicture> {
  late final _bytes = base64Decode(widget.picture);

  @override
  Widget build(BuildContext context) => Panel(
    padding: EdgeInsets.zero,
    child: Image.memory(_bytes, fit: BoxFit.fitWidth, cacheWidth: 1200, semanticLabel: widget.label),
  );
}
