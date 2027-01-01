import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/vault_form.dart';
import 'package:richebutler/pages/vault_share.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/vault_look.dart';
import 'package:richebutler/widgets/card_face.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show VaultFields, VaultItem, VaultKind;

/// A saved card, or the bank details of an account. Nothing secret is on screen before someone asks for it.
class VaultPage extends ConsumerWidget {
  const VaultPage(this.id, {required this.name, super.key});

  final String id;
  final String name;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final items = ref.watch(vaultProvider);
    final item = items.value?.where((item) => item.id == id).firstOrNull;
    final linked = ref
        .watch(accountsProvider)
        .value
        ?.where((account) => account.id == item?.accountId)
        .firstOrNull
        ?.name;
    return SectionPage(
      title: item?.label ?? name,
      error: items.hasValue ? items.error : null,
      onRefresh: () => ref.refresh(vaultProvider.future),
      children: [
        if (item != null) ...[
          if (item.kind == VaultKind.card)
            Align(
              alignment: Alignment.centerLeft,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 360),
                child: CardFace(item, linkedTo: linked),
              ),
            ),
          if (!item.isMine) Text(texts.ownerTold(item.ownerName)),
          _Details(item, key: ValueKey(item)),
          _Sharing(item),
          if (item.isMine) _Changes(item),
        ] else if (items.hasError && !items.hasValue)
          Problem(text: failureText(texts, items.error!), onRetry: () => ref.invalidate(vaultProvider))
        else if (!items.hasValue)
          const Skeleton(height: 200),
      ],
    );
  }
}

/// Shows everything for half a minute after a tap, then hides it again. Also when someone leaves the app.
class _Details extends ConsumerStatefulWidget {
  const _Details(this.item, {super.key});

  final VaultItem item;

  @override
  ConsumerState<_Details> createState() => _DetailsState();
}

class _DetailsState extends ConsumerState<_Details> with Sending, WidgetsBindingObserver {
  static const _shownFor = Duration(seconds: 30);

  VaultFields? _shown;
  DateTime? _until;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  /// Already while it goes to the background, or the picture among the open apps would show the numbers.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && _shown != null) _hide();
  }

  void _hide() {
    _timer?.cancel();
    if (mounted) setState(() => _shown = null);
  }

  Future<void> _show() => send(() async {
    final fields = await ref.read(vaultServiceProvider).reveal(widget.item.id);
    if (!mounted) return;
    // The look is on the list now.
    ref.invalidate(vaultAccessProvider(widget.item.id));
    _until = DateTime.now().add(_shownFor);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _secondsLeft <= 0 ? _hide() : setState(() {}));
    setState(() => _shown = fields);
  });

  int get _secondsLeft => (_until!.difference(DateTime.now()).inMilliseconds / 1000).ceil();

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final shown = _shown;
    if (item.problem != null) {
      return Panel(
        child: Text(item.problem!, style: TextStyle(color: context.colors.loss)),
      );
    }
    final rows = shown != null
        ? [
            for (final field in VaultField.values)
              if (shown.valueOf(field) case final value?)
                _Row(
                  label: vaultFieldLabel(texts, field),
                  value: field == VaultField.number ? groupedCard(value) : value,
                  copied: field == VaultField.note ? null : value,
                ),
          ]
        : [
            if (item.ending != null && item.kind != VaultKind.card)
              _Row(label: texts.accountNumber, value: '•••• ${item.ending}'),
            if (item.ifsc != null) _Row(label: 'IFSC', value: item.ifsc!, copied: item.ifsc),
            if (item.branch != null) _Row(label: texts.branch, value: item.branch!, copied: item.branch),
          ];
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final row in rows) ...[row, const Divider()],
          if (rows.isNotEmpty) const SizedBox(height: 12),
          FailureLine(failure),
          if (shown == null)
            FilledButton.icon(
              onPressed: isBusy ? null : _show,
              icon: const Icon(LucideIcons.eye, size: 18),
              label: Text(texts.showDetails),
            )
          else
            OutlinedButton.icon(
              onPressed: _hide,
              icon: const Icon(LucideIcons.eyeOff, size: 18),
              label: Text(texts.hideIn('$_secondsLeft')),
            ),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({required this.label, required this.value, this.copied});

  final String label;
  final String value;

  /// What the button copies. Without it, there is none.
  final String? copied;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Row(
      children: [
        Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: context.styles.bodySmall),
                Text(value, style: context.styles.titleSmall),
              ],
            ),
          ),
        ),
        if (copied case final copied?)
          IconButton(
            tooltip: texts.copyOf(label),
            icon: const Icon(LucideIcons.copy, size: 18),
            onPressed: () async {
              final messenger = ScaffoldMessenger.of(context);
              await Clipboard.setData(ClipboardData(text: copied));
              messenger
                ..removeCurrentSnackBar()
                ..showSnackBar(SnackBar(content: Text(texts.copiedOf(label))));
            },
          ),
      ],
    );
  }
}

/// Who can see it, and who did.
class _Sharing extends StatelessWidget {
  const _Sharing(this.item);

  final VaultItem item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isShared = item.shares.isNotEmpty;
    Widget row(IconData icon, String title, String about, VoidCallback onTap) => ListTile(
      leading: Icon(icon, size: 18, color: context.colors.accent),
      title: Text(title, style: context.styles.titleSmall),
      subtitle: Text(about, style: context.styles.bodySmall),
      trailing: Icon(LucideIcons.chevronRight, size: 16, color: context.colors.muted),
      onTap: onTap,
    );
    return Panel(
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          if (item.isMine) ...[
            row(
              LucideIcons.share2,
              isShared ? texts.sharedWith(item.shares.map((share) => share.name).join(', ')) : texts.onlyYouSee,
              isShared ? texts.changeShares : texts.shareIt,
              () => openForm<void>(context, VaultShareForm(item)),
            ),
            const Divider(),
          ],
          row(
            LucideIcons.history,
            item.isMine ? texts.whoLooked : texts.whenLooked,
            item.isMine ? texts.lookWritten : texts.sameRecord(item.ownerName),
            () => openPage(context, VaultAccessPage(item)),
          ),
        ],
      ),
    );
  }
}

class _Changes extends ConsumerStatefulWidget {
  const _Changes(this.item);

  final VaultItem item;

  @override
  ConsumerState<_Changes> createState() => _ChangesState();
}

class _ChangesState extends ConsumerState<_Changes> with Sending {
  Future<void> _change() => send(() async {
    final fields = await ref.read(vaultServiceProvider).reveal(widget.item.id);
    if (!mounted) return;
    ref.invalidate(vaultAccessProvider(widget.item.id));
    unawaited(openForm<void>(context, VaultForm(kind: widget.item.kind, item: widget.item, fields: fields)));
  });

  Future<void> _delete(Texts texts) async {
    final isSure = await confirm(context, title: texts.deleteVault(widget.item.label), action: texts.delete);
    if (isSure) await sendAndClose(() => ref.read(changesProvider).vault((service) => service.remove(widget.item.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        FailureLine(failure),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            if (widget.item.problem == null)
              OutlinedButton(onPressed: isBusy ? null : _change, child: Text(texts.change)),
            OutlinedButton(
              style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
              onPressed: isBusy ? null : () => _delete(texts),
              child: Text(texts.delete),
            ),
          ],
        ),
      ],
    );
  }
}
