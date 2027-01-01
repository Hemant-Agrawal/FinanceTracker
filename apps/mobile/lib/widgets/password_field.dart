import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';

/// A password with dots, which a tap on the eye shows. The phone can fill it in.
class PasswordField extends StatefulWidget {
  const PasswordField({required this.label, required this.controller, this.hint, this.isNew = false, super.key});

  final String label;
  final TextEditingController controller;
  final String? hint;

  /// One that is being chosen, so the phone can offer a strong one.
  final bool isNew;

  @override
  State<PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<PasswordField> {
  bool _isShown = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return MergeSemantics(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 6,
        children: [
          Text(widget.label, style: context.styles.bodySmall),
          TextField(
            controller: widget.controller,
            maxLength: 128,
            obscureText: !_isShown,
            autocorrect: false,
            enableSuggestions: false,
            enableIMEPersonalizedLearning: false,
            autofillHints: [if (widget.isNew) AutofillHints.newPassword else AutofillHints.password],
            decoration: InputDecoration(
              counterText: '',
              suffixIcon: IconButton(
                tooltip: _isShown ? texts.hidePassword : texts.showPassword,
                icon: Icon(_isShown ? LucideIcons.eyeOff : LucideIcons.eye, size: 18),
                onPressed: () => setState(() => _isShown = !_isShown),
              ),
            ),
          ),
          if (widget.hint != null) Text(widget.hint!, style: context.styles.bodySmall),
        ],
      ),
    );
  }
}
