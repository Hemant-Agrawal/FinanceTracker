import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show AddedBy, Attachment, Transaction;

/// Photos and PDFs kept with a transaction, and the statement it came from.
class AttachedFiles extends ConsumerStatefulWidget {
  const AttachedFiles(this.row, {super.key});

  final Transaction row;

  @override
  ConsumerState<AttachedFiles> createState() => _AttachedFilesState();
}

class _AttachedFilesState extends ConsumerState<AttachedFiles> with Sending {
  Future<void> _add(Texts texts) async {
    final phone = ref.read(phoneFilesProvider);
    final choose = await chooseFrom<Future<PhoneFile?> Function()>(
      context,
      title: texts.addPhotoPdf,
      choices: [
        for (final (choose, icon, title) in [
          (phone.takePhoto, LucideIcons.camera, texts.takePhoto),
          (phone.choosePhoto, LucideIcons.image, texts.choosePhoto),
          (phone.choosePdf, LucideIcons.fileText, texts.choosePdf),
        ])
          Choice(
            value: choose,
            icon: IconTile(icon: icon, tint: 0),
            title: title,
          ),
      ],
    );
    if (choose == null || !mounted) return;
    await send(() async {
      final file = await choose();
      if (file != null) await ref.read(changesProvider).files((service) => service.add(widget.row.id, file));
    });
  }

  Future<void> _openStatement(String id, String name) => send(() async {
    final bytes = await ref.read(filesServiceProvider).readStatement(id);
    await ref.read(phoneFilesProvider).open(PhoneFile(name, bytes));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final row = widget.row;
    final files = ref.watch(attachmentsProvider(row.id));
    final list = files.value ?? const <Attachment>[];
    final statement = row.addedBy == AddedBy.import_ ? ref.watch(statementOfProvider(row.id)).value : null;
    final failed = failure ?? (files.hasValue ? null : files.error);
    if (!row.canEdit && list.isEmpty && statement == null && failed == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          if (row.canEdit || list.isNotEmpty) Text(texts.files, style: context.styles.titleSmall),
          if (list.isNotEmpty)
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [for (final file in list) _FileTile(file, canEdit: row.canEdit, key: ValueKey(file.id))],
            ),
          if (row.canEdit)
            OutlinedButton.icon(
              onPressed: isBusy ? null : () => _add(texts),
              icon: const Icon(LucideIcons.paperclip, size: 16),
              label: Text(isBusy ? texts.saving : texts.addPhotoPdf),
            ),
          if (statement != null) ...[
            Text(texts.fromStatement, style: context.styles.titleSmall),
            OutlinedButton.icon(
              onPressed: isBusy ? null : () => _openStatement(statement.id, statement.name),
              icon: const Icon(LucideIcons.fileText, size: 16),
              label: Text(statement.name, maxLines: 1, overflow: TextOverflow.ellipsis),
            ),
          ],
          FailureLine(failed),
        ],
      ),
    );
  }
}

class _FileTile extends ConsumerStatefulWidget {
  const _FileTile(this.file, {required this.canEdit, super.key});

  final Attachment file;
  final bool canEdit;

  @override
  ConsumerState<_FileTile> createState() => _FileTileState();
}

class _FileTileState extends ConsumerState<_FileTile> with Sending {
  static const _side = 104.0;

  Attachment get file => widget.file;
  bool get _isPicture => file.type.startsWith('image/');

  void _open() {
    if (_isPicture) {
      openPage(context, _PicturePage(file));
      return;
    }
    send(() async {
      final bytes = await ref.read(filesServiceProvider).read(file.id);
      await ref.read(phoneFilesProvider).open(PhoneFile(file.name, bytes));
    });
  }

  Future<void> _remove(Texts texts) async {
    final isSure = await confirm(context, title: texts.deleteForGood(file.name), action: texts.delete);
    if (isSure && mounted) await send(() => ref.read(changesProvider).files((service) => service.remove(file.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return SizedBox(
      width: _side,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Stack(
            children: [
              Semantics(
                button: true,
                label: texts.openNamed(file.name),
                excludeSemantics: true,
                onTap: isBusy ? null : _open,
                child: Material(
                  color: context.colors.page,
                  clipBehavior: Clip.antiAlias,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                    side: BorderSide(color: context.colors.line),
                  ),
                  child: InkWell(
                    onTap: isBusy ? null : _open,
                    child: SizedBox.square(dimension: _side, child: _isPicture ? _Picture(file.id) : _Name(file.name)),
                  ),
                ),
              ),
              if (widget.canEdit)
                PositionedDirectional(
                  top: 0,
                  end: 0,
                  child: IconButton(
                    style: IconButton.styleFrom(backgroundColor: context.colors.surface.withValues(alpha: 0.9)),
                    visualDensity: VisualDensity.compact,
                    tooltip: texts.deleteNamed(file.name),
                    onPressed: isBusy ? null : () => _remove(texts),
                    icon: const Icon(LucideIcons.trash2, size: 14),
                  ),
                ),
            ],
          ),
          FailureLine(failure),
        ],
      ),
    );
  }
}

class _Name extends StatelessWidget {
  const _Name(this.name);

  final String name;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(8, 36, 8, 8),
    child: Column(
      spacing: 4,
      children: [
        Icon(LucideIcons.fileText, size: 22, color: context.colors.muted),
        Expanded(
          child: Text(name, overflow: TextOverflow.ellipsis, maxLines: 1, style: context.styles.bodySmall),
        ),
      ],
    ),
  );
}

class _Picture extends ConsumerWidget {
  const _Picture(this.id);

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) => switch (ref.watch(attachedPictureProvider(id))) {
    AsyncValue(:final value?) => Image.memory(
      value,
      fit: BoxFit.cover,
      cacheWidth: 400,
      errorBuilder: (context, _, _) => Icon(LucideIcons.imageOff, color: context.colors.muted),
    ),
    AsyncError() => Icon(LucideIcons.imageOff, color: context.colors.muted),
    _ => const SizedBox.shrink(),
  };
}

/// The whole picture. Two fingers make it larger.
class _PicturePage extends ConsumerWidget {
  const _PicturePage(this.file);

  final Attachment file;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    return Scaffold(
      appBar: AppBar(title: BarTitle(file.name)),
      body: SafeArea(
        child: switch (ref.watch(attachedPictureProvider(file.id))) {
          AsyncValue(:final value?) => InteractiveViewer(
            maxScale: 6,
            child: Center(child: Image.memory(value, semanticLabel: file.name)),
          ),
          AsyncError(:final error) => Problem(
            text: failureText(texts, error),
            onRetry: () => ref.invalidate(attachedPictureProvider(file.id)),
          ),
          _ => Center(child: CircularProgressIndicator(semanticsLabel: texts.loading)),
        },
      ),
    );
  }
}
