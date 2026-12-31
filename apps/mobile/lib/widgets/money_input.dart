import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/utils/money.dart';

/// A field for an amount. Its commas come when someone leaves it. While they type, the app never changes the text:
/// the keyboard of a phone does not wait for that, so a key pressed at the same moment would get lost.
class MoneyInput extends StatefulWidget {
  const MoneyInput({
    required this.text,
    required this.onChanged,
    this.currency = rupee,
    this.decimals = 2,
    this.isEnabled = true,
    this.autofocus = false,
    this.style,
    this.decoration = const InputDecoration(),
    super.key,
  });

  /// What it starts with, without commas between the groups.
  final String text;
  final ValueChanged<String> onChanged;
  final String currency;
  final int decimals;
  final bool isEnabled;
  final bool autofocus;
  final TextStyle? style;
  final InputDecoration decoration;

  @override
  State<MoneyInput> createState() => _MoneyInputState();
}

class _MoneyInputState extends State<MoneyInput> {
  /// Kept here, because someone can leave the field before the page was drawn with what they typed last.
  late String _typed = widget.text;

  late final _controller = TextEditingController(text: _grouped);
  late final _focus = FocusNode()..addListener(_onFocus);

  String get _grouped => groupTyped(_typed, currency: widget.currency, decimals: widget.decimals);

  @override
  void didUpdateWidget(MoneyInput old) {
    super.didUpdateWidget(old);
    // Another account can have another currency, with other groups.
    if (old.currency != widget.currency && !_focus.hasFocus) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _onFocus());
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _onFocus() {
    if (!mounted) return;
    final text = _focus.hasFocus ? plainTyped(_typed, decimals: widget.decimals) ?? _typed : _grouped;
    if (text == _controller.text) return;
    _controller.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: text.length),
    );
  }

  /// The style, made smaller until the whole amount fits. A digit that is cut off reads as another amount.
  TextStyle? _fitting(BuildContext context, double width) {
    final style = widget.style ?? DefaultTextStyle.of(context).style;
    final painter = TextPainter(
      text: TextSpan(text: _controller.text, style: style),
      textDirection: TextDirection.ltr,
      textScaler: MediaQuery.textScalerOf(context),
    )..layout();
    // With room for the caret.
    final free = max(width - 6, 1);
    final needed = painter.width;
    painter.dispose();
    return needed <= free ? style : style.copyWith(fontSize: (style.fontSize ?? 16) * free / needed);
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, size) => ListenableBuilder(
      listenable: _controller,
      builder: (context, _) => TextField(
        controller: _controller,
        focusNode: _focus,
        enabled: widget.isEnabled,
        autofocus: widget.autofocus,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        textInputAction: TextInputAction.next,
        // Nothing a number pad can type is refused. This is for what someone pastes.
        inputFormatters: [FilteringTextInputFormatter.allow(RegExp('[0-9.,]'))],
        style: _fitting(context, size.maxWidth - (widget.decoration.contentPadding == EdgeInsets.zero ? 0 : 48)),
        decoration: widget.decoration,
        onChanged: (text) => widget.onChanged(_typed = text),
      ),
    ),
  );
}
