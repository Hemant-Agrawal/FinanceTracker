import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/utils/server_words.dart';

void main() {
  final words = ServerWords(const {
    'This file is empty.': 'Diese Datei ist leer.',
    'Choose an account.': 'Wähle ein Konto.',
    '{name} is not here.': '{name} ist nicht da.',
    '{name} is not here any more.': '{name} ist nicht mehr da.',
    'Only {who} can do this.': 'Das dürfen nur {who}.',
    'owners and editors': 'Besitzer und Bearbeiter',
    'Under {category}': 'Unter {category}',
    'Home|category': 'Zuhause',
  });

  test('says the sentences of the server in another language', () {
    expect(words.translate('This file is empty.'), 'Diese Datei ist leer.');
    expect(words.translate('Ravi is not here any more.'), 'Ravi ist nicht mehr da.');
    expect(words.translate('Only owners and editors can do this.'), 'Das dürfen nur Besitzer und Bearbeiter.');
    expect(words.translate('Under Home'), 'Unter Zuhause');
  });

  test('takes several sentences apart, and leaves what it does not know', () {
    expect(words.translate('This file is empty. Choose an account.'), 'Diese Datei ist leer. Wähle ein Konto.');
    expect(words.translate('This file is empty. Made up.'), 'Diese Datei ist leer. Made up.');
    expect(words.translate('Something \$1 new'), 'Something \$1 new');
  });
}
