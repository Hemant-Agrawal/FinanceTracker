import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';

/// A page of areas under a title. Pulling it down asks the server again.
class PageList extends StatelessWidget {
  const PageList({required this.title, required this.children, required this.onRefresh, this.subtitle, super.key});

  final String title;
  final String? subtitle;
  final List<Widget> children;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: () => quietly(onRefresh),
    child: ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(Sizes.side),
      children: [
        Semantics(header: true, child: Text(title, style: context.styles.titleLarge)),
        if (subtitle != null) Text(subtitle!, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
        for (final child in children) ...[const SizedBox(height: Sizes.gap), child],
      ],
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
