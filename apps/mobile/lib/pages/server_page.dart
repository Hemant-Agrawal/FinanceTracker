import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/server_service.dart';
import 'package:richebutler/widgets/night.dart';

/// The first page: where is the server?
class ServerPage extends ConsumerStatefulWidget {
  const ServerPage({super.key});

  @override
  ConsumerState<ServerPage> createState() => _ServerPageState();
}

class _ServerPageState extends ConsumerState<ServerPage> {
  final _address = TextEditingController();
  bool _isBusy = false;
  Object? _error;

  @override
  void dispose() {
    _address.dispose();
    super.dispose();
  }

  Future<void> _connect() async {
    if (_isBusy) return;
    setState(() {
      _isBusy = true;
      _error = null;
    });
    try {
      await ref.read(sessionProvider.notifier).connect(_address.text);
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return NightPage(
      title: texts.connectTitle,
      text: texts.connectText,
      children: [
        NightField(
          label: texts.serverAddress,
          hint: texts.serverHint,
          controller: _address,
          autofocus: true,
          keyboard: TextInputType.url,
          autofill: const [AutofillHints.url],
          action: TextInputAction.go,
          error: switch (_error) {
            null => null,
            InvalidAddress() => texts.serverInvalid,
            NeedsSetup(:final address) => texts.serverNew(address.origin),
            RequestFailure(kind: FailureKind.unreachable) => texts.serverSilent,
            RequestFailure(kind: FailureKind.certificate) => texts.serverCertificate,
            _ => texts.serverOther,
          },
          onChanged: () => setState(() => _error = null),
          onSubmitted: _connect,
        ),
        const SizedBox(height: 16),
        NightButton(label: texts.continueAction, icon: LucideIcons.arrowRight, isBusy: _isBusy, onPressed: _connect),
      ],
    );
  }
}
