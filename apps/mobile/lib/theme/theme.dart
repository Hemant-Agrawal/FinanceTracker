import 'package:flutter/services.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/widgets/motion.dart';

/// The sizes of docs/DESIGN.md for touch screens.
abstract final class Sizes {
  static const side = 16.0;
  static const gap = 12.0;
  static const card = 14.0;
  static const control = 8.0;
  static const controlHeight = 40.0;
  static const signInHeight = 52.0;
}

const _fonts = ['Anek Latin Ext', 'Anek Devanagari'];

TextTheme _texts(AppColors colors) {
  TextStyle style(double size, double line, FontWeight weight) => TextStyle(
    fontFamily: 'Anek Latin',
    fontFamilyFallback: _fonts,
    fontSize: size,
    height: line / size,
    // Hindi letters would stand too high otherwise.
    leadingDistribution: TextLeadingDistribution.even,
    fontWeight: weight,
    color: colors.ink,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
  return TextTheme(
    headlineLarge: style(36, 40, FontWeight.w600),
    headlineMedium: style(32, 36, FontWeight.w700),
    titleLarge: style(22, 30, FontWeight.w700),
    titleMedium: style(16, 24, FontWeight.w600),
    titleSmall: style(14, 20, FontWeight.w600),
    // Fields use this one. Smaller text makes a phone zoom in.
    bodyLarge: style(16, 24, FontWeight.w400),
    bodyMedium: style(14, 20, FontWeight.w400),
    bodySmall: style(12.5, 17, FontWeight.w400).copyWith(color: colors.muted),
    labelLarge: style(14, 20, FontWeight.w600),
    labelMedium: style(12.5, 17, FontWeight.w600),
    labelSmall: style(12.5, 17, FontWeight.w500),
  );
}

ThemeData _theme(AppColors colors, Brightness brightness) {
  final texts = _texts(colors);
  final round = RoundedRectangleBorder(borderRadius: BorderRadius.circular(Sizes.control));
  OutlineInputBorder border(Color color, [double width = 1]) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(Sizes.control),
    borderSide: BorderSide(color: color, width: width),
  );
  return ThemeData(
    brightness: brightness,
    extensions: [colors],
    textTheme: texts,
    fontFamily: 'Anek Latin',
    fontFamilyFallback: _fonts,
    colorScheme: ColorScheme(
      brightness: brightness,
      primary: colors.accent,
      onPrimary: colors.onAccent,
      secondary: colors.accent,
      onSecondary: colors.onAccent,
      error: colors.loss,
      onError: colors.surface,
      surface: colors.surface,
      onSurface: colors.ink,
      onSurfaceVariant: colors.muted,
      surfaceContainerHighest: colors.hover,
      outline: colors.fieldLine,
      outlineVariant: colors.line,
      surfaceTint: Colors.transparent,
    ),
    scaffoldBackgroundColor: colors.page,
    splashFactory: const TouchFeedback(InkSparkle.splashFactory),
    dividerTheme: DividerThemeData(color: colors.line, thickness: 1, space: 1),
    appBarTheme: AppBarThemeData(
      backgroundColor: colors.page,
      foregroundColor: colors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleTextStyle: texts.titleLarge,
      centerTitle: false,
      systemOverlayStyle: brightness == Brightness.dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
    ),
    actionIconTheme: ActionIconThemeData(
      closeButtonIconBuilder: (_) => const Icon(LucideIcons.x, size: 20),
      backButtonIconBuilder: (_) => const Icon(LucideIcons.arrowLeft, size: 20),
    ),
    inputDecorationTheme: InputDecorationThemeData(
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      enabledBorder: border(colors.fieldLine),
      disabledBorder: border(colors.line),
      focusedBorder: border(colors.accent, 2),
      errorBorder: border(colors.loss),
      focusedErrorBorder: border(colors.loss, 2),
      hintStyle: texts.bodyLarge!.copyWith(color: colors.muted),
      errorMaxLines: 4,
      helperMaxLines: 4,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(minimumSize: const Size(0, 44), shape: round, textStyle: texts.labelLarge),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 44),
        shape: round,
        foregroundColor: colors.ink,
        side: BorderSide(color: colors.line),
        textStyle: texts.labelLarge,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        minimumSize: const Size(0, Sizes.controlHeight),
        shape: round,
        textStyle: texts.labelLarge,
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: colors.surface,
      titleTextStyle: texts.titleMedium,
      contentTextStyle: texts.bodyMedium,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(Sizes.card)),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: colors.surface,
      showDragHandle: true,
      dragHandleColor: colors.line,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(Sizes.card))),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: colors.ink,
      contentTextStyle: texts.bodyMedium!.copyWith(color: colors.page),
    ),
  );
}

final lightTheme = _theme(AppColors.light, Brightness.light);
final darkTheme = _theme(AppColors.dark, Brightness.dark);

extension TextsOfTheme on BuildContext {
  TextTheme get styles => Theme.of(this).textTheme;
}
