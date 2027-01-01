import 'package:material_ui/material_ui.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';

/// A page that was opened from the menu, with the way back at its top.
class SectionPage extends StatelessWidget {
  const SectionPage({
    required this.title,
    required this.children,
    required this.onRefresh,
    this.subtitle,
    this.error,
    this.action,
    super.key,
  });

  final String title;
  final String? subtitle;
  final List<Widget> children;
  final Future<void> Function() onRefresh;
  final Object? error;

  /// The main button of the page.
  final Widget? action;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: BarTitle(title), actions: [?action, const SizedBox(width: 8)]),
    body: SafeArea(
      top: false,
      child: PageList(subtitle: subtitle, error: error, onRefresh: onRefresh, children: children),
    ),
  );
}
