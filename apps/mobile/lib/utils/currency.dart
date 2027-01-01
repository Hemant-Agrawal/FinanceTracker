import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler_api/api.dart' show Account;

/// How amounts of an account are typed and shown.
({String currency, int decimals}) moneyOf(Account account) => switch (account.foreign) {
  null => (currency: rupee, decimals: 2),
  final foreign => (currency: foreign.currency, decimals: foreign.decimals),
};

/// Rates are in millionths of a rupee.
const _rateDecimals = 6;

/// Reads how many rupees one unit is. Null when it is no number above zero.
int? parseExchangeRate(String text) {
  final rate = parseMoney(text, decimals: _rateDecimals);
  return rate == null || rate == 0 ? null : rate;
}

/// A rate as someone would type it, without zeros at its end.
String typedExchangeRate(int rate) {
  final text = typedMoney(rate, decimals: _rateDecimals);
  return text.contains('.') ? text.replaceFirst(RegExp(r'0+$'), '') : text;
}

/// Such as US Dollar. A currency that only a newer server knows shows its letters.
String currencyName(Texts texts, String code) =>
    code == rupee ? texts.indianRupees : _names[texts.localeName]?[code] ?? code;

/// What the currencies are called that an account can have, in the languages of the app. From Unicode CLDR.
const _names = {
  'en': {
    'USD': 'US Dollar',
    'EUR': 'Euro',
    'GBP': 'British Pound',
    'AED': 'United Arab Emirates Dirham',
    'SGD': 'Singapore Dollar',
    'AUD': 'Australian Dollar',
    'BHD': 'Bahraini Dinar',
    'CAD': 'Canadian Dollar',
    'CHF': 'Swiss Franc',
    'CNY': 'Chinese Yuan',
    'HKD': 'Hong Kong Dollar',
    'IDR': 'Indonesian Rupiah',
    'JPY': 'Japanese Yen',
    'KRW': 'South Korean Won',
    'KWD': 'Kuwaiti Dinar',
    'LKR': 'Sri Lankan Rupee',
    'MYR': 'Malaysian Ringgit',
    'NPR': 'Nepalese Rupee',
    'NZD': 'New Zealand Dollar',
    'OMR': 'Omani Rial',
    'QAR': 'Qatari Riyal',
    'SAR': 'Saudi Riyal',
    'SEK': 'Swedish Krona',
    'THB': 'Thai Baht',
    'VND': 'Vietnamese Dong',
    'ZAR': 'South African Rand',
  },
  'hi': {
    'USD': 'यूएस डॉलर',
    'EUR': 'यूरो',
    'GBP': 'ब्रिटिश पाउंड स्टर्लिंग',
    'AED': 'संयुक्त अरब अमीरात दिरहाम',
    'SGD': 'सिंगापुर डॉलर',
    'AUD': 'ऑस्ट्रेलियाई डॉलर',
    'BHD': 'बहरीनी दिनार',
    'CAD': 'कनाडाई डॉलर',
    'CHF': 'स्विस फ़्रैंक',
    'CNY': 'चीनी युआन',
    'HKD': 'हाँगकाँग डॉलर',
    'IDR': 'इंडोनेशियाई रुपिया',
    'JPY': 'जापानी येन',
    'KRW': 'दक्षिण कोरियाई वॉन',
    'KWD': 'कुवैती दिनार',
    'LKR': 'श्रीलंकाई रुपया',
    'MYR': 'मलेशियाई रिंगित',
    'NPR': 'नेपाली रुपया',
    'NZD': 'न्यूज़ीलैंड डॉलर',
    'OMR': 'ओमानी रियाल',
    'QAR': 'क़तरी रियाल',
    'SAR': 'सउदी रियाल',
    'SEK': 'स्वीडीश क्रोना',
    'THB': 'थाई बहत',
    'VND': 'वियतनामी डोंग',
    'ZAR': 'दक्षिण अफ़्रीकी रैंड',
  },
  'de': {
    'USD': 'US-Dollar',
    'EUR': 'Euro',
    'GBP': 'Britisches Pfund',
    'AED': 'VAE-Dirham',
    'SGD': 'Singapur-Dollar',
    'AUD': 'Australischer Dollar',
    'BHD': 'Bahrain-Dinar',
    'CAD': 'Kanadischer Dollar',
    'CHF': 'Schweizer Franken',
    'CNY': 'Renminbi Yuan',
    'HKD': 'Hongkong-Dollar',
    'IDR': 'Indonesische Rupiah',
    'JPY': 'Japanischer Yen',
    'KRW': 'Südkoreanischer Won',
    'KWD': 'Kuwait-Dinar',
    'LKR': 'Sri-Lanka-Rupie',
    'MYR': 'Malaysischer Ringgit',
    'NPR': 'Nepalesische Rupie',
    'NZD': 'Neuseeland-Dollar',
    'OMR': 'Omanischer Rial',
    'QAR': 'Katar-Riyal',
    'SAR': 'Saudi-Rial',
    'SEK': 'Schwedische Krone',
    'THB': 'Thailändischer Baht',
    'VND': 'Vietnamesischer Dong',
    'ZAR': 'Südafrikanischer Rand',
  },
  'es': {
    'USD': 'dólar estadounidense',
    'EUR': 'euro',
    'GBP': 'libra esterlina',
    'AED': 'dírham de los Emiratos Árabes Unidos',
    'SGD': 'dólar singapurense',
    'AUD': 'dólar australiano',
    'BHD': 'dinar bareiní',
    'CAD': 'dólar canadiense',
    'CHF': 'franco suizo',
    'CNY': 'yuan renminbi',
    'HKD': 'dólar hongkonés',
    'IDR': 'rupia indonesia',
    'JPY': 'yen japonés',
    'KRW': 'won surcoreano',
    'KWD': 'dinar kuwaití',
    'LKR': 'rupia esrilanquesa',
    'MYR': 'ringit malasio',
    'NPR': 'rupia nepalí',
    'NZD': 'dólar neozelandés',
    'OMR': 'rial omaní',
    'QAR': 'rial catarí',
    'SAR': 'rial saudí',
    'SEK': 'corona sueca',
    'THB': 'bat tailandés',
    'VND': 'dong vietnamita',
    'ZAR': 'rand sudafricano',
  },
  'fr': {
    'USD': 'dollar des États-Unis',
    'EUR': 'euro',
    'GBP': 'livre sterling',
    'AED': 'dirham des Émirats arabes unis',
    'SGD': 'dollar de Singapour',
    'AUD': 'dollar australien',
    'BHD': 'dinar bahreïni',
    'CAD': 'dollar canadien',
    'CHF': 'franc suisse',
    'CNY': 'yuan renminbi chinois',
    'HKD': 'dollar de Hong Kong',
    'IDR': 'roupie indonésienne',
    'JPY': 'yen japonais',
    'KRW': 'won sud-coréen',
    'KWD': 'dinar koweïtien',
    'LKR': 'roupie srilankaise',
    'MYR': 'ringgit malais',
    'NPR': 'roupie népalaise',
    'NZD': 'dollar néo-zélandais',
    'OMR': 'riyal omanais',
    'QAR': 'riyal qatari',
    'SAR': 'riyal saoudien',
    'SEK': 'couronne suédoise',
    'THB': 'baht thaïlandais',
    'VND': 'dông vietnamien',
    'ZAR': 'rand sud-africain',
  },
};
