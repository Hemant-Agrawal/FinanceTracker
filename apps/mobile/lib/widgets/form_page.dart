import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';

/// Something typed is not right. The text says what, in the language of the app.
class FormProblem implements Exception {
  const FormProblem(this.text);

  final String text;
}

/// For pages and sheets that send something: one at a time, and with what went wrong.
mixin Sending<T extends ConsumerStatefulWidget> on ConsumerState<T> {
  bool isBusy = false;
  Object? failure;

  /// Whether it worked. What was typed is read in [change] too, so a [FormProblem] there is said without asking the
  /// server.
  Future<bool> send(Future<void> Function() change) async {
    if (isBusy) return false;
    setState(() {
      isBusy = true;
      failure = null;
    });
    try {
      await change();
      return true;
    } on Exception catch (problem) {
      if (mounted) setState(() => failure = problem);
      return false;
    } finally {
      if (mounted) setState(() => isBusy = false);
    }
  }

  /// Sends it and closes the page or sheet.
  Future<void> sendAndClose(Future<void> Function() change) async {
    final navigator = Navigator.of(context);
    if (await send(change) && mounted) navigator.pop();
  }

  void clearFailure() {
    if (failure != null) setState(() => failure = null);
  }
}

/// What went wrong, read out as soon as it appears. Nothing while all is well.
class FailureLine extends StatelessWidget {
  const FailureLine(this.failure, {super.key});

  final Object? failure;

  @override
  Widget build(BuildContext context) => switch (failure) {
    null => const SizedBox.shrink(),
    final problem => Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Semantics(
        liveRegion: true,
        child: Text(
          problem is FormProblem ? problem.text : failureText(Texts.of(context), problem),
          style: context.styles.bodyMedium!.copyWith(color: context.colors.loss),
        ),
      ),
    ),
  };
}

/// A form on a page of its own. Its button stays in reach at the bottom.
class FormPage extends StatelessWidget {
  const FormPage({
    required this.title,
    required this.children,
    required this.action,
    required this.onSave,
    this.failure,
    this.isBusy = false,
    this.busyText,
    super.key,
  });

  final String title;
  final List<Widget> children;

  /// What the button says.
  final String action;

  /// Empty while it cannot be sent.
  final VoidCallback? onSave;
  final Object? failure;
  final bool isBusy;

  /// What the button says meanwhile. Empty for saving.
  final String? busyText;

  @override
  Widget build(BuildContext context) {
    Widget narrow(Widget child) => Align(
      alignment: Alignment.topCenter,
      heightFactor: 1,
      child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 560), child: child),
    );
    return Scaffold(
      appBar: AppBar(leading: const CloseButton(), title: BarTitle(title)),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: SafeArea(
              top: false,
              bottom: false,
              child: Align(
                alignment: Alignment.topCenter,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 560),
                  child: Cascade(
                    child: ListView.separated(
                      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                      padding: const EdgeInsets.all(Sizes.side),
                      itemCount: children.length,
                      separatorBuilder: (_, _) => const SizedBox(height: Sizes.gap),
                      itemBuilder: (_, index) => Arriving(index: index, child: children[index]),
                    ),
                  ),
                ),
              ),
            ),
          ),
          Material(
            color: context.colors.surface,
            child: SafeArea(
              top: false,
              minimum: const EdgeInsets.all(Sizes.gap),
              child: narrow(
                Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    FailureLine(failure),
                    FilledButton(
                      onPressed: isBusy ? null : onSave,
                      child: Text(isBusy ? busyText ?? Texts.of(context).saving : action),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// The one big number of a form, in rupees unless it says another currency.
class BigAmount extends StatelessWidget {
  const BigAmount({
    required this.label,
    required this.text,
    required this.onChanged,
    this.currency = rupee,
    this.decimals = 2,
    super.key,
  });

  final String label;
  final String text;
  final ValueChanged<String> onChanged;
  final String currency;
  final int decimals;

  @override
  Widget build(BuildContext context) => MoneyInput(
    key: const Key('amount'),
    text: text,
    currency: currency,
    decimals: decimals,
    style: context.styles.headlineMedium,
    decoration: InputDecoration(
      labelText: label,
      prefixText: symbolOf(currency),
      floatingLabelBehavior: FloatingLabelBehavior.always,
    ),
    onChanged: onChanged,
  );
}

Future<T?> openForm<T>(BuildContext context, Widget form) {
  // What was said about the last change would lie on the button of the form.
  ScaffoldMessenger.of(context).removeCurrentSnackBar();
  return Navigator.of(context).push(MaterialPageRoute<T>(fullscreenDialog: true, builder: (_) => form));
}

Future<void> openPage(BuildContext context, Widget page) =>
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

Future<void> openSheet(BuildContext context, Widget sheet) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  constraints: const BoxConstraints(maxWidth: 560),
  builder: (_) => sheet,
);

/// Asks before something is gone for good.
Future<bool> confirm(BuildContext context, {required String title, required String action, String? text}) async {
  final texts = Texts.of(context);
  final isSure = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: text == null ? null : Text(text),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context, false), child: Text(texts.cancel)),
        TextButton(
          style: TextButton.styleFrom(foregroundColor: context.colors.loss),
          onPressed: () => Navigator.pop(context, true),
          child: Text(action),
        ),
      ],
    ),
  );
  return isSure ?? false;
}

/// Says what was done, with the way back while it can be seen.
void showUndo(ScaffoldMessengerState messenger, Texts texts, String text, Future<void> Function() undo) => messenger
  ..clearSnackBars()
  ..showSnackBar(
    SnackBar(
      content: Text(text),
      duration: const Duration(seconds: 8),
      persist: false,
      action: SnackBarAction(
        label: texts.undo,
        onPressed: () async {
          try {
            await undo();
          } on Exception catch (failure) {
            messenger.showSnackBar(SnackBar(content: Text(failureText(texts, failure))));
          }
        },
      ),
    ),
  );
