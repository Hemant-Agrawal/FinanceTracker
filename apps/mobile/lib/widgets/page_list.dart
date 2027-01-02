import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';

/// A page of areas under a title. Pulling it down asks the server again.
class PageList extends StatelessWidget {
  const PageList({required this.children, required this.onRefresh, this.title, this.subtitle, this.error, super.key});

  /// Empty when the bar above already has it.
  final String? title;
  final String? subtitle;
  final List<Widget> children;
  final Future<void> Function() onRefresh;

  /// Why asking again did not work, while the old answer still stands there.
  final Object? error;

  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: () => quietly(onRefresh),
    child: Cascade(
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(Sizes.side),
        children: [
          if (title != null) Heading(title!),
          if (subtitle != null)
            Text(subtitle!, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
          if (error != null) Outdated(error!),
          for (final (index, child) in children.indexed) ...[
            const SizedBox(height: Sizes.gap),
            Arriving(index: index, child: child),
          ],
        ],
      ),
    ),
  );
}

/// The page itself says what went wrong, so the arrow that turns while it loads does not have to.
Future<void> quietly(Future<void> Function() refresh) async {
  try {
    await refresh();
  } on Exception {
    return;
  }
}
