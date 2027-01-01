import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/country_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/currency.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';

/// Who someone is to the others here.
class ProfilePage extends ConsumerStatefulWidget {
  const ProfilePage({super.key});

  @override
  ConsumerState<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends ConsumerState<ProfilePage> with Sending {
  late final _me = ref.read(signedInProvider).me;
  late final _name = TextEditingController(text: _me.name);
  late String? _country = _me.country;
  late String _currency = _me.currency;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) => sendAndClose(() {
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    return ref
        .read(changesProvider)
        .person((service) => service.saveProfile(name: name, country: _country, currency: _currency));
  });

  Future<void> _chooseCountry() async {
    final chosen = await Navigator.of(context)
        .push(MaterialPageRoute<CountryChoice>(builder: (_) => CountryPage(chosen: _country)));
    if (chosen != null && mounted) setState(() => _country = chosen.code);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final countries = ref.watch(countriesProvider(texts.localeName)).value ?? const {};
    final currencies = ref.watch(currenciesProvider).value ?? const [];
    return FormPage(
      title: texts.profile,
      action: texts.saveChanges,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        const _Picture(),
        WordField(key: const Key('name'), label: texts.nameWord, controller: _name, hint: texts.nameSeen),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(texts.email, style: context.styles.bodySmall),
            Text(_me.email, style: context.styles.titleSmall),
            Text(texts.signInWithIt, style: context.styles.bodySmall),
          ],
        ),
        ChoiceTile(
          icon: const IconTile(icon: LucideIcons.globe, tint: 1),
          label: texts.country,
          value: _country == null ? texts.notChosen : countries[_country] ?? _country!,
          onTap: _chooseCountry,
        ),
        Text(texts.countryText, style: context.styles.bodySmall),
        OptionTile<String>(
          icon: const IconTile(icon: LucideIcons.coins, tint: 2),
          label: texts.currencyLabel,
          chosen: _currency,
          options: [
            (rupee, texts.indianRupees),
            for (final item in currencies)
              // Without a daily rate there is nothing to show totals by.
              if (item.daily != null || item.code == _currency)
                (item.code, '${currencyName(texts, item.code)} (${item.code})'),
            if (currencies.isEmpty && _currency != rupee) (_currency, _currency),
          ],
          onChosen: (code) => setState(() => _currency = code),
        ),
        Text(texts.currencyText, style: context.styles.bodySmall),
      ],
    );
  }
}

class _Picture extends ConsumerStatefulWidget {
  const _Picture();

  @override
  ConsumerState<_Picture> createState() => _PictureState();
}

class _PictureState extends ConsumerState<_Picture> with Sending {
  Future<void> _choose() => send(() async {
    final file = await ref.read(phoneFilesProvider).choosePhoto();
    if (file != null) await ref.read(changesProvider).person((service) => service.setPicture(file));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final hasPicture = ref.watch(ownPictureProvider).value != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Row(
          spacing: Sizes.side,
          children: [
            const OwnAvatar(size: 72),
            Expanded(
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: isBusy ? null : _choose,
                    icon: const Icon(LucideIcons.camera, size: 16),
                    label: Text(hasPicture ? texts.changePicture : texts.addPicture),
                  ),
                  if (hasPicture)
                    OutlinedButton(
                      onPressed: isBusy
                          ? null
                          : () => send(() => ref.read(changesProvider).person((service) => service.removePicture())),
                      child: Text(texts.remove),
                    ),
                ],
              ),
            ),
          ],
        ),
        FailureLine(failure),
        Text(texts.pictureText, style: context.styles.bodySmall),
      ],
    );
  }
}
