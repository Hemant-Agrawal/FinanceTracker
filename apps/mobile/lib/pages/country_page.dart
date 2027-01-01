import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/parts.dart';

/// What was chosen. Its code is empty for no country.
class CountryChoice {
  const CountryChoice(this.code);

  final String? code;
}

/// All countries, with a search because there are many.
class CountryPage extends ConsumerStatefulWidget {
  const CountryPage({required this.chosen, super.key});

  final String? chosen;

  @override
  ConsumerState<CountryPage> createState() => _CountryPageState();
}

class _CountryPageState extends ConsumerState<CountryPage> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final all = ref.watch(countriesProvider(texts.localeName)).value ?? const {};
    final typed = _search.trim().toLowerCase();
    final found = [
      if (typed.isEmpty) (null, texts.notChosen),
      for (final MapEntry(key: code, value: name) in (all.entries.toList()..sort((a, b) => a.value.compareTo(b.value))))
        if (name.toLowerCase().contains(typed)) (code, name),
    ];
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.country)),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, 8),
              child: TextField(
                onChanged: (text) => setState(() => _search = text),
                decoration: InputDecoration(
                  hintText: texts.searchWord,
                  prefixIcon: const Icon(LucideIcons.search, size: 18),
                ),
              ),
            ),
            Expanded(
              child: ListView.builder(
                itemCount: found.length,
                itemBuilder: (context, index) {
                  final (code, name) = found[index];
                  return ListTile(
                    title: Text(name, style: context.styles.titleSmall),
                    selected: code == widget.chosen,
                    trailing: code == widget.chosen
                        ? Icon(LucideIcons.check, size: 18, color: context.colors.accent)
                        : null,
                    onTap: () => Navigator.pop(context, CountryChoice(code)),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
