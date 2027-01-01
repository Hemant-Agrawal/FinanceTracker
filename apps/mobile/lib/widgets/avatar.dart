import 'dart:typed_data';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/category_icon.dart' show tintNumber;

/// The first letters of the first and the last name.
String initialsOf(String name) {
  final words = name.trim().split(RegExp(r'\s+'));
  return [
    words.first,
    if (words.length > 1) words.last,
  ].map((word) => word.characters.take(1).toString()).join().toUpperCase();
}

/// The picture of whoever is signed in, or their letters on the color their name has in the browser too.
class OwnAvatar extends ConsumerWidget {
  const OwnAvatar({required this.size, super.key});

  final double size;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final name = ref.watch(signedInProvider).me.name;
    final picture = ref.watch(ownPictureProvider).value;
    return ExcludeSemantics(
      child: ClipOval(
        child: SizedBox.square(dimension: size, child: _content(context, name, picture)),
      ),
    );
  }

  Widget _content(BuildContext context, String name, Uint8List? picture) {
    final letters = _Letters(name, size: size);
    if (picture == null) return letters;
    return Image.memory(
      picture,
      fit: BoxFit.cover,
      gaplessPlayback: true,
      cacheWidth: (size * MediaQuery.devicePixelRatioOf(context)).round(),
      errorBuilder: (_, _, _) => letters,
    );
  }
}

class _Letters extends StatelessWidget {
  const _Letters(this.name, {required this.size});

  final String name;
  final double size;

  @override
  Widget build(BuildContext context) {
    final (background, foreground) = context.colors.tints[tintNumber(name)];
    return ColoredBox(
      color: background,
      child: Center(
        child: Text(
          initialsOf(name),
          textScaler: TextScaler.noScaling,
          style: context.styles.titleSmall!.copyWith(color: foreground, fontSize: size * 0.38, height: 1),
        ),
      ),
    );
  }
}

/// The letters of someone, on the color their name has everywhere. The name always stands next to it.
class Avatar extends StatelessWidget {
  const Avatar(this.name, {this.size = 36, super.key});

  final String name;
  final double size;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ClipOval(
      child: SizedBox.square(
        dimension: size,
        child: _Letters(name, size: size),
      ),
    ),
  );
}
