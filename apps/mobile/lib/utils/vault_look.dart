import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler_api/api.dart';

String cardTypeLabel(Texts texts, CardType? type) => switch (type) {
  CardType.debit => texts.cardDebit,
  CardType.credit => texts.kindCard,
  CardType.prepaid => texts.cardPrepaid,
  _ => texts.cardWord,
};

/// Everything that can be saved with a card or an account, in the order it is shown.
enum VaultField { number, expiry, accountNumber, ifsc, branch, customerId, upiId, holderName, phone, nominee, note }

const cardFields = [VaultField.number, VaultField.expiry, VaultField.holderName, VaultField.note];
const accountFields = [
  VaultField.accountNumber,
  VaultField.ifsc,
  VaultField.branch,
  VaultField.holderName,
  VaultField.customerId,
  VaultField.upiId,
  VaultField.phone,
  VaultField.nominee,
  VaultField.note,
];

String vaultFieldLabel(Texts texts, VaultField field) => switch (field) {
  VaultField.number => texts.cardNumber,
  VaultField.expiry => texts.validUntil,
  VaultField.accountNumber => texts.accountNumber,
  VaultField.ifsc => 'IFSC',
  VaultField.branch => texts.branch,
  VaultField.customerId => texts.customerId,
  VaultField.upiId => texts.upiId,
  VaultField.holderName => texts.nameOnIt,
  VaultField.phone => texts.registeredMobile,
  VaultField.nominee => texts.nominee,
  VaultField.note => texts.note,
};

extension FieldsByName on VaultFields {
  String? valueOf(VaultField field) => switch (field) {
    VaultField.number => number,
    VaultField.expiry => expiry,
    VaultField.accountNumber => accountNumber,
    VaultField.ifsc => ifsc,
    VaultField.branch => branch,
    VaultField.customerId => customerId,
    VaultField.upiId => upiId,
    VaultField.holderName => holderName,
    VaultField.phone => phone,
    VaultField.nominee => nominee,
    VaultField.note => note,
  };
}

/// A card number in groups of four.
String groupedCard(String number) => number.replaceAllMapped(RegExp('.{4}(?=.)'), (match) => '${match[0]}\u00a0');
