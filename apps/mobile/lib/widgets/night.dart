import 'package:flutter/services.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';

const appName = 'RicheButler';

/// The frame of every page before someone is signed in. Always dark, as in the browser.
class NightPage extends StatelessWidget {
  const NightPage({required this.title, required this.text, required this.children, super.key});

  final String title;
  final String text;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: darkTheme,
      child: AnnotatedRegion(
        value: SystemUiOverlayStyle.light,
        child: Builder(
          builder: (context) => Scaffold(
            body: SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: const EdgeInsets.all(24),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 400),
                    child: AutofillGroup(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(Sizes.control),
                                child: Image.asset(
                                  'assets/icon.png',
                                  width: 32,
                                  height: 32,
                                  excludeFromSemantics: true,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Text(appName, style: context.styles.titleMedium),
                            ],
                          ),
                          const SizedBox(height: 32),
                          Semantics(
                            header: true,
                            child: Text(title, textAlign: TextAlign.center, style: context.styles.headlineMedium),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            text,
                            textAlign: TextAlign.center,
                            style: context.styles.bodyLarge!.copyWith(color: context.colors.muted),
                          ),
                          const SizedBox(height: 28),
                          ...children,
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A field with its name above it and what is wrong with it below.
class NightField extends StatefulWidget {
  const NightField({
    required this.label,
    required this.controller,
    this.hint,
    this.error,
    this.isPassword = false,
    this.keyboard,
    this.autofill,
    this.autofocus = false,
    this.action,
    this.onChanged,
    this.onSubmitted,
    super.key,
  });

  final String label;
  final TextEditingController controller;
  final String? hint;
  final String? error;
  final bool isPassword;
  final TextInputType? keyboard;
  final List<String>? autofill;
  final bool autofocus;
  final TextInputAction? action;
  final VoidCallback? onChanged;
  final VoidCallback? onSubmitted;

  @override
  State<NightField> createState() => _NightFieldState();
}

class _NightFieldState extends State<NightField> {
  bool _isShown = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ExcludeSemantics(child: Text(widget.label, style: context.styles.titleSmall)),
        const SizedBox(height: 6),
        Semantics(
          label: widget.label,
          child: TextField(
            controller: widget.controller,
            obscureText: widget.isPassword && !_isShown,
            keyboardType: widget.keyboard,
            autofillHints: widget.autofill,
            autofocus: widget.autofocus,
            autocorrect: false,
            enableSuggestions: false,
            textInputAction: widget.action,
            style: context.styles.bodyLarge,
            onChanged: (_) => widget.onChanged?.call(),
            onSubmitted: (_) => widget.onSubmitted?.call(),
            decoration: InputDecoration(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              filled: true,
              fillColor: context.colors.surface,
              helperText: widget.hint,
              errorText: widget.error,
              suffixIcon: widget.isPassword
                  ? IconButton(
                      tooltip: _isShown ? texts.hidePassword : texts.showPassword,
                      icon: Icon(_isShown ? LucideIcons.eyeOff : LucideIcons.eye, size: 18),
                      onPressed: () => setState(() => _isShown = !_isShown),
                    )
                  : null,
            ),
          ),
        ),
      ],
    );
  }
}

/// The main button of a page. It cannot be pressed twice.
class NightButton extends StatelessWidget {
  const NightButton({required this.label, required this.icon, required this.onPressed, this.isBusy = false, super.key});

  final String label;
  final IconData icon;
  final VoidCallback onPressed;
  final bool isBusy;

  @override
  Widget build(BuildContext context) => FilledButton.icon(
    style: FilledButton.styleFrom(
      minimumSize: const Size.fromHeight(Sizes.signInHeight),
      textStyle: context.styles.titleMedium,
    ),
    onPressed: isBusy ? () {} : onPressed,
    icon: isBusy
        ? SizedBox.square(
            dimension: 18,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: context.colors.onAccent,
              semanticsLabel: Texts.of(context).loading,
            ),
          )
        : Icon(icon, size: 18),
    label: Text(label),
  );
}

/// About the whole form, above its first field.
class NightNote extends StatelessWidget {
  const NightNote(this.text, {this.color, this.icon, super.key});

  final String text;

  /// Empty for something neutral.
  final Color? color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(Sizes.control),
        border: Border.all(color: color ?? context.colors.line),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (icon != null) ...[Icon(icon, size: 18, color: color), const SizedBox(width: 10)],
          Expanded(
            child: Text(text, style: context.styles.bodyMedium!.copyWith(color: color)),
          ),
        ],
      ),
    ),
  );
}
