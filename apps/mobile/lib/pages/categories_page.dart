import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/category_form.dart';
import 'package:richebutler/pages/rules_page.dart';
import 'package:richebutler/pages/tag_form.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Category, CategoryKind, Space, SpaceKind, SpaceRole, Tag;

/// Every space has categories of its own, so a family can sort its money differently from its members.
class CategoriesPage extends ConsumerStatefulWidget {
  const CategoriesPage({super.key});

  @override
  ConsumerState<CategoriesPage> createState() => _CategoriesPageState();
}

class _CategoriesPageState extends ConsumerState<CategoriesPage> {
  CategoryKind _kind = CategoryKind.expense;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final all = ref.watch(allCategoriesProvider);
    final tags = ref.watch(tagsProvider);
    final categories = all.value;
    return SectionPage(
      title: texts.categoriesTitle,
      error: categories == null ? null : all.error ?? tags.error,
      onRefresh: () => Future.wait([ref.refresh(allCategoriesProvider.future), ref.refresh(tagsProvider.future)]),
      action: IconButton(
        tooltip: texts.rules,
        icon: const Icon(LucideIcons.wandSparkles, size: 20),
        onPressed: () => openPage(context, const RulesPage()),
      ),
      children: [
        ChoicePills<CategoryKind>(
          options: [(CategoryKind.expense, texts.spendingWord), (CategoryKind.income, texts.billIncome)],
          chosen: _kind,
          onChosen: (kind) => setState(() => _kind = kind),
        ),
        if (all.hasError && categories == null)
          Problem(text: failureText(texts, all.error!), onRetry: () => ref.invalidate(allCategoriesProvider))
        else if (categories == null)
          const Skeleton(height: 320)
        else ...[
          for (final space in ref.watch(signedInProvider).me.spaces)
            if (categories[space.id] case final list?) _SpaceCategories(space: space, kind: _kind, all: list),
          if (tags.value case final list?) _Tags(list),
        ],
      ],
    );
  }
}

class _SpaceCategories extends StatelessWidget {
  const _SpaceCategories({required this.space, required this.kind, required this.all});

  final Space space;
  final CategoryKind kind;
  final List<Category> all;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final canEdit = space.role != SpaceRole.viewer;
    final own = all.where((item) => item.kind == kind);
    return Section(
      title: space.kind == SpaceKind.private ? texts.justYou : space.name,
      action: canEdit
          ? TextButton.icon(
              onPressed: () => openForm<void>(context, CategoryForm(spaceId: space.id, kind: kind)),
              icon: const Icon(LucideIcons.plus, size: 16),
              label: Text(texts.addCategory),
            )
          : null,
      children: [
        for (final item in [...own.where((item) => !item.hidden), ...own.where((item) => item.hidden)])
          _Line(
            key: ValueKey(item.id),
            icon: Opacity(
              opacity: item.hidden ? 0.5 : 1,
              child: CategoryIcon(name: item.name, spaceId: space.id),
            ),
            title: categoryTitle(texts, item.name),
            about: item.hidden ? texts.hiddenWord : null,
            isQuiet: item.hidden,
            onTap: canEdit
                ? () => openForm<void>(context, CategoryForm(spaceId: space.id, kind: kind, item: item))
                : null,
          ),
      ],
    );
  }
}

/// Tags appear by using them. Here they can only be put in order.
class _Tags extends ConsumerWidget {
  const _Tags(this.tags);

  final List<Tag> tags;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final spaces = {for (final space in ref.watch(signedInProvider).me.spaces) space.id: space};
    return Section(
      title: texts.tags,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
          child: Text(texts.tagsText, style: context.styles.bodySmall),
        ),
        for (final tag in tags)
          _Line(
            key: ValueKey(tag.id),
            title: tag.name,
            about: [
              if (tag.count == 1) texts.oneTransaction else texts.manyTransactions('${tag.count}'),
              if (spaces[tag.spaceId] case Space(kind: SpaceKind.family, :final name)) name,
            ].join(', '),
            onTap: spaces[tag.spaceId]?.role == SpaceRole.viewer ? null : () => openForm<void>(context, TagForm(tag)),
          ),
      ],
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({required this.title, required this.onTap, this.icon, this.about, this.isQuiet = false, super.key});

  final Widget? icon;
  final String title;
  final String? about;
  final bool isQuiet;

  /// Empty for someone who may only look.
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        spacing: 12,
        children: [
          ?icon,
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.styles.titleSmall!.copyWith(color: isQuiet ? context.colors.muted : null)),
                if (about != null) Text(about!, style: context.styles.bodySmall),
              ],
            ),
          ),
          if (onTap != null) Icon(LucideIcons.chevronRight, size: 16, color: context.colors.muted),
        ],
      ),
    ),
  );
}
