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
    required this.tones,
    required this.series,
  });

  static const light = AppColors(
    page: Color(0xFFE1E6ED),
    surface: Color(0xFFEFF2F6),
    line: Color(0xFFD0D7E1),
    ink: Color(0xFF1F2636),
    muted: Color(0xFF515B6F),
    accent: Color(0xFF2F49AD),
    gain: Color(0xFF17663F),
    loss: Color(0xFFA32D27),
    due: Color(0xFF754C00),
    onAccent: Color(0xFFFFFFFF),
    fieldLine: Color(0xFF7A8496),
    hover: Color(0xFFD8DFE9),
    tints: [
      (Color(0xFFD9E0F5), Color(0xFF2B46B8)),
      (Color(0xFFD0E7DE), Color(0xFF17654A)),
      (Color(0xFFEFDCCD), Color(0xFF8A4513)),
      (Color(0xFFE6D8ED), Color(0xFF74368F)),
      (Color(0xFFF0D7DD), Color(0xFF9C2F4B)),
      (Color(0xFFD0E4EC), Color(0xFF1B5F7A)),
    ],
    tones: (gain: Color(0xFFDBEBE2), loss: Color(0xFFF3E3DF), moved: Color(0xFFDFE6F6)),
    series: [
      Color(0xFF257DE0),
      Color(0xFFE86420),
      Color(0xFF00A585),
      Color(0xFFD98F00),
      Color(0xFFE4699A),
      Color(0xFF00801A),
      Color(0xFF6A4CE2),
      Color(0xFFDC3C3F),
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
    // The colours above, 13 percent of each on the surface.
    tones: (gain: Color(0xFF17292B), loss: Color(0xFF2B2229), moved: Color(0xFF1E253A)),
    series: [
      Color(0xFF338CED),
      Color(0xFFE76624),
      Color(0xFF00A888),
      Color(0xFFD28E05),
      Color(0xFFE24D8B),
      Color(0xFF0AAC23),
      Color(0xFF9887EF),
      Color(0xFFEB6263),
    ],
  );

  final Color page, surface, line, ink, muted, accent, gain, loss, due;
  final Color onAccent, fieldLine, hover;

  /// Background and foreground of the six soft tints. They tell things apart and mean nothing.
  final List<(Color, Color)> tints;

  /// Behind the amount in the form, for money that comes, goes or only moves.
  final ({Color gain, Color loss, Color moved}) tones;

  /// Parts of a chart, in an order that was checked for colour blindness. The same as in the browser.
  final List<Color> series;

  @override
  AppColors copyWith() => this;

  @override
  AppColors lerp(AppColors? other, double t) => t < 0.5 || other == null ? this : other;
}

extension ColorsOf on BuildContext {
  AppColors get colors => Theme.of(this).extension<AppColors>()!;
}
