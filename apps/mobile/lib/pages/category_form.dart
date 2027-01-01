import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler_api/api.dart' show Category, CategoryChangeInput, CategoryInput, CategoryKind;

/// Adds a category to a space, or changes one.
class CategoryForm extends ConsumerStatefulWidget {
  const CategoryForm({required this.spaceId, required this.kind, this.item, super.key});

  final String spaceId;
  final CategoryKind kind;

  /// Empty for a new one.
  final Category? item;

  @override
  ConsumerState<CategoryForm> createState() => _CategoryFormState();
}

class _CategoryFormState extends ConsumerState<CategoryForm> with Sending {
  final _name = TextEditingController();
  late String _picture = widget.item?.icon ?? usualPicture(widget.item?.standardName);
  bool _isFilled = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final item = widget.item;
    if (_isFilled || item == null) return;
    _name.text = categoryTitle(Texts.of(context), item.name);
    _isFilled = true;
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) => sendAndClose(() {
    final name = typedCategory(texts, _name.text);
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    return ref
        .read(changesProvider)
        .sorting(
          (service) => switch (widget.item) {
            null => service.addCategory(widget.spaceId, CategoryInput(kind: widget.kind, name: name, icon: _picture)),
            final item => service.changeCategory(
              widget.spaceId,
              item.id,
              CategoryChangeInput(name: name, icon: _picture),
            ),
          },
        );
  });

  Future<void> _hide(Category item) => sendAndClose(
    () => ref
        .read(changesProvider)
        .sorting(
          (service) => service.changeCategory(widget.spaceId, item.id, CategoryChangeInput(hidden: !item.hidden)),
        ),
  );

  Future<void> _delete(Category item) => sendAndClose(
    () => ref.read(changesProvider).sorting((service) => service.removeCategory(widget.spaceId, item.id)),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    return FormPage(
      title: item == null ? texts.addCategory : texts.changeNamed(categoryTitle(texts, item.name)),
      action: item == null ? texts.addCategory : texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        Row(
          spacing: 12,
          children: [
            ListenableBuilder(
              listenable: _name,
              builder: (_, _) =>
                  CategoryIcon(name: typedCategory(texts, _name.text), spaceId: widget.spaceId, picture: _picture),
            ),
            Expanded(
              child: TextField(
                key: const Key('name'),
                controller: _name,
                maxLength: 80,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: widget.kind == CategoryKind.expense ? texts.suchAsPets : texts.suchAsRent,
                  counterText: '',
                ),
                onChanged: (_) => clearFailure(),
              ),
            ),
          ],
        ),
        if (item != null) Text(texts.newNameOlder, style: context.styles.bodySmall),
        Text(texts.pictureWord, style: context.styles.titleSmall),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            for (final MapEntry(key: picture, value: icon) in categoryPictures.entries)
              _Picture(
                icon: icon,
                label: pictureName(texts, picture),
                isOn: picture == _picture,
                onTap: () => setState(() => _picture = picture),
              ),
          ],
        ),
        if (item != null && item.isFallback)
          Text(texts.categoryStays, style: context.styles.bodySmall)
        else if (item != null) ...[
          const Divider(),
          Text(item.hidden ? texts.categoryHidden : texts.categoryHide, style: context.styles.bodySmall),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: isBusy ? null : () => _hide(item),
                child: Text(item.hidden ? texts.showAgain : texts.hide),
              ),
              TextButton(
                style: TextButton.styleFrom(foregroundColor: context.colors.loss),
                onPressed: isBusy ? null : () => _delete(item),
                child: Text(texts.delete),
              ),
            ],
          ),
        ],
      ],
    );
  }
}

class _Picture extends StatelessWidget {
  const _Picture({required this.icon, required this.label, required this.isOn, required this.onTap});

  final IconData icon;
  final String label;
  final bool isOn;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Semantics(
      button: true,
      selected: isOn,
      label: label,
      child: Material(
        color: isOn ? colors.tones.moved : colors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(Sizes.control),
          side: BorderSide(color: isOn ? colors.accent : colors.fieldLine),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox.square(
            dimension: 48,
            child: Icon(icon, size: 20, color: isOn ? colors.accent : colors.muted),
          ),
        ),
      ),
    );
  }
}
