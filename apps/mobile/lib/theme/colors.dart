import 'package:material_ui/material_ui.dart';

/// The roles of docs/DESIGN.md. A test compares them with the table there.
@immutable
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({
    required this.page,
    required this.surface,
    required this.line,
    required this.ink,
    required this.muted,
    required this.accent,
    required this.gain,
    required this.loss,
    required this.due,
    required this.onAccent,
    required this.fieldLine,
    required this.hover,
    required this.tints,
  });

  static const light = AppColors(
    page: Color(0xFFF6F7F9),
    surface: Color(0xFFFFFFFF),
    line: Color(0xFFE3E6EB),
    ink: Color(0xFF1B2130),
    muted: Color(0xFF5D667A),
    accent: Color(0xFF2B46B8),
    gain: Color(0xFF1B7A4B),
    loss: Color(0xFFB8322A),
    due: Color(0xFF8A5A00),
    onAccent: Color(0xFFFFFFFF),
    fieldLine: Color(0xFF8790A1),
    hover: Color(0xFFEEF0F4),
    tints: [
      (Color(0xFFE6EBFB), Color(0xFF2B46B8)),
      (Color(0xFFDFF1EA), Color(0xFF17654A)),
      (Color(0xFFF8E8DC), Color(0xFF8A4513)),
      (Color(0xFFF1E5F6), Color(0xFF74368F)),
      (Color(0xFFFAE5EA), Color(0xFF9C2F4B)),
      (Color(0xFFE0EFF5), Color(0xFF1B5F7A)),
    ],
  );

  static const dark = AppColors(
    page: Color(0xFF05070D),
    surface: Color(0xFF0D121C),
    line: Color(0xFF1F2737),
    ink: Color(0xFFE8EAE9),
    muted: Color(0xFF9AA4B8),
    accent: Color(0xFF93A7FF),
    gain: Color(0xFF5CC48D),
    loss: Color(0xFFF08A80),
    due: Color(0xFFF0B866),
    onAccent: Color(0xFF0A0E18),
    fieldLine: Color(0xFF6B7588),
    hover: Color(0xFF161D2B),
    tints: [
      (Color(0xFF26304F), Color(0xFFA9B8FF)),
      (Color(0xFF1D3A31), Color(0xFF7ED3B0)),
      (Color(0xFF44301F), Color(0xFFF0B288)),
      (Color(0xFF3B2A46), Color(0xFFDCAEF0)),
      (Color(0xFF46272F), Color(0xFFF3A7B9)),
      (Color(0xFF1C3743), Color(0xFF8BCBE4)),
    ],
  );

  final Color page, surface, line, ink, muted, accent, gain, loss, due;
  final Color onAccent, fieldLine, hover;

  /// Background and foreground of the six soft tints. They tell things apart and mean nothing.
  final List<(Color, Color)> tints;

  @override
  AppColors copyWith() => this;

  @override
  AppColors lerp(AppColors? other, double t) => t < 0.5 || other == null ? this : other;
}

extension ColorsOf on BuildContext {
  AppColors get colors => Theme.of(this).extension<AppColors>()!;
}
