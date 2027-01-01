import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/api/server_route.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/server_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';

/// Which of the two addresses is in use.
class RouteText extends StatelessWidget {
  const RouteText(this.route, {super.key});

  final ServerRoute route;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return ListenableBuilder(
      listenable: route,
      builder: (context, _) => Text(switch (route) {
        ServerRoute(home: null) => texts.homeOff,
        ServerRoute(isAtHome: true) => texts.homeUsed,
        _ => texts.homeNotUsed(route.main.origin),
      }, style: context.styles.bodySmall),
    );
  }
}

/// A second address, for the network the server is in.
class HomeNetworkPage extends ConsumerStatefulWidget {
  const HomeNetworkPage(this.route, {super.key});

  final ServerRoute route;

  @override
  ConsumerState<HomeNetworkPage> createState() => _HomeNetworkPageState();
}

class _HomeNetworkPageState extends ConsumerState<HomeNetworkPage> {
  late final _address = TextEditingController(text: widget.route.home?.address.origin);
  bool _isBusy = false;
  Object? _error;

  @override
  void dispose() {
    _address.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() change) async {
    if (_isBusy) return;
    setState(() {
      _isBusy = true;
      _error = null;
    });
    try {
      await change();
      if (mounted) _address.text = widget.route.home?.address.origin ?? '';
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  Future<void> _save() => _run(() => ref.read(sessionProvider.notifier).addHome(_address.text));

  String? _errorText(Texts texts) => switch (_error) {
    null => null,
    InvalidAddress() => texts.serverInvalid,
    HomeRefused(:final problem) => switch (problem) {
      HomeProblem.serverTooOld => texts.homeTooOld,
      HomeProblem.sameAddress => texts.homeSame,
      HomeProblem.notAtHome => texts.homeOutside,
      HomeProblem.otherServer => texts.homeOther,
    },
    RequestFailure(kind: FailureKind.unreachable) => texts.serverSilent,
    final error => failureText(texts, error),
  };

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final main = widget.route.main;
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    return Scaffold(
      appBar: AppBar(title: Text(texts.homeNetwork)),
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: ListView(
              padding: const EdgeInsets.all(Sizes.side),
              children: [
                Text(texts.homeNetworkText(main.origin), style: context.styles.bodyLarge),
                const SizedBox(height: 20),
                TextField(
                  controller: _address,
                  keyboardType: TextInputType.url,
                  autocorrect: false,
                  enableSuggestions: false,
                  textInputAction: TextInputAction.done,
                  style: context.styles.bodyLarge,
                  decoration: InputDecoration(
                    labelText: texts.homeAddress,
                    helperText: texts.homeHint,
                    errorText: _errorText(texts),
                    errorMaxLines: 6,
                    floatingLabelBehavior: FloatingLabelBehavior.always,
                  ),
                  onChanged: (_) => setState(() => _error = null),
                  onSubmitted: (_) => _save(),
                ),
                const SizedBox(height: 12),
                if (!_address.text.trim().startsWith('https://'))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 8,
                      children: [
                        Icon(LucideIcons.lockOpen, size: 18, color: context.colors.due),
                        Expanded(
                          child: Text(
                            texts.homePlain,
                            style: context.styles.bodyMedium!.copyWith(color: context.colors.due),
                          ),
                        ),
                      ],
                    ),
                  ),
                Text(texts.homeCheck, style: muted),
                if (!main.isEncrypted) ...[
                  const SizedBox(height: 12),
                  Text(texts.homeOnlyMain(main.origin, texts.changeServer), style: muted),
                ],
                const SizedBox(height: 20),
                FilledButton(onPressed: _isBusy ? null : _save, child: Text(_isBusy ? texts.saving : texts.save)),
                ListenableBuilder(
                  listenable: widget.route,
                  builder: (context, _) => widget.route.home == null
                      ? const SizedBox.shrink()
                      : Column(
                          children: [
                            const SizedBox(height: 8),
                            TextButton(
                              onPressed: _isBusy ? null : () => _run(ref.read(sessionProvider.notifier).removeHome),
                              child: Text(texts.homeRemove),
                            ),
                            const SizedBox(height: 12),
                            RouteText(widget.route),
                          ],
                        ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
