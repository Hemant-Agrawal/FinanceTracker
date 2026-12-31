//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Transaction {
  /// Returns a new [Transaction] instance.
  Transaction({
    required this.id,
    required this.spaceId,
    required this.date,
    required this.description,
    required this.type,
    required this.category,
    required this.account,
    required this.accountId,
    required this.targetId,
    required this.amount,
    required this.foreign,
    required this.received,
    required this.addedBy,
    required this.addedByName,
    required this.bankText,
    required this.canEdit,
    required this.acrossSpaces,
    required this.split,
    required this.family,
    this.parts = const [],
    this.people = const [],
    this.reward,
    required this.loanPayment,
    required this.refundOf,
    required this.refunded,
    required this.needsReview,
    this.tags = const [],
    required this.files,
  });

  String id;

  String spaceId;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  TransactionType type;

  /// Category name, or the receiving account for a transfer.
  String category;

  String account;

  String accountId;

  /// The category or receiving account.
  String targetId;

  /// Whole paise, so 12550 is ₹125.50. Negative for money out, positive for money in. Transfers show the amount moved.
  int amount;

  /// The same amount as the account has it, when that is not in rupees.
  ForeignAmount? foreign;

  /// What arrived, when a transfer reached an account that is not in rupees.
  ForeignAmount? received;

  AddedBy addedBy;

  String addedByName;

  /// What the bank wrote, for imported transactions.
  String? bankText;

  bool canEdit;

  /// One half of money moved between two spaces. It cannot be edited.
  bool acrossSpaces;

  /// The group it is split in.
  TransactionSplit? split;

  /// The family it was paid for with your own money.
  String? family;

  /// Set when it is divided over several categories.
  List<EntryPart>? parts;

  /// Everyone who sees it or has a share in it, the person asking first.
  List<String> people;

  /// What the card gave for it.
  TransactionReward? reward;

  /// The loan it paid. The kind is empty until someone says what it was.
  TransactionLoanPayment? loanPayment;

  /// The expense this money came back for.
  RefundedExpense? refundOf;

  /// Whole paise that came back for this expense so far.
  int refunded;

  /// Added by a machine that was not sure. Waits for a look.
  bool needsReview;

  List<String> tags;

  /// How many files are kept with it.
  int files;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Transaction &&
          other.id == id &&
          other.spaceId == spaceId &&
          other.date == date &&
          other.description == description &&
          other.type == type &&
          other.category == category &&
          other.account == account &&
          other.accountId == accountId &&
          other.targetId == targetId &&
          other.amount == amount &&
          other.foreign == foreign &&
          other.received == received &&
          other.addedBy == addedBy &&
          other.addedByName == addedByName &&
          other.bankText == bankText &&
          other.canEdit == canEdit &&
          other.acrossSpaces == acrossSpaces &&
          other.split == split &&
          other.family == family &&
          _deepEquality.equals(other.parts, parts) &&
          _deepEquality.equals(other.people, people) &&
          other.reward == reward &&
          other.loanPayment == loanPayment &&
          other.refundOf == refundOf &&
          other.refunded == refunded &&
          other.needsReview == needsReview &&
          _deepEquality.equals(other.tags, tags) &&
          other.files == files;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (spaceId.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (type.hashCode) +
      (category.hashCode) +
      (account.hashCode) +
      (accountId.hashCode) +
      (targetId.hashCode) +
      (amount.hashCode) +
      (foreign == null ? 0 : foreign!.hashCode) +
      (received == null ? 0 : received!.hashCode) +
      (addedBy.hashCode) +
      (addedByName.hashCode) +
      (bankText == null ? 0 : bankText!.hashCode) +
      (canEdit.hashCode) +
      (acrossSpaces.hashCode) +
      (split == null ? 0 : split!.hashCode) +
      (family == null ? 0 : family!.hashCode) +
      (parts == null ? 0 : parts!.hashCode) +
      (people.hashCode) +
      (reward == null ? 0 : reward!.hashCode) +
      (loanPayment == null ? 0 : loanPayment!.hashCode) +
      (refundOf == null ? 0 : refundOf!.hashCode) +
      (refunded.hashCode) +
      (needsReview.hashCode) +
      (tags.hashCode) +
      (files.hashCode);

  @override
  String toString() =>
      'Transaction[id=$id, spaceId=$spaceId, date=$date, description=$description, type=$type, category=$category, account=$account, accountId=$accountId, targetId=$targetId, amount=$amount, foreign=$foreign, received=$received, addedBy=$addedBy, addedByName=$addedByName, bankText=$bankText, canEdit=$canEdit, acrossSpaces=$acrossSpaces, split=$split, family=$family, parts=$parts, people=$people, reward=$reward, loanPayment=$loanPayment, refundOf=$refundOf, refunded=$refunded, needsReview=$needsReview, tags=$tags, files=$files]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'id'] = this.id;
    json[r'spaceId'] = this.spaceId;
    json[r'date'] = this.date;
    json[r'description'] = this.description;
    json[r'type'] = this.type;
    json[r'category'] = this.category;
    json[r'account'] = this.account;
    json[r'accountId'] = this.accountId;
    json[r'targetId'] = this.targetId;
    json[r'amount'] = this.amount;
    if (this.foreign != null) {
      json[r'foreign'] = this.foreign;
    } else {
      json[r'foreign'] = null;
    }
    if (this.received != null) {
      json[r'received'] = this.received;
    } else {
      json[r'received'] = null;
    }
    json[r'addedBy'] = this.addedBy;
    json[r'addedByName'] = this.addedByName;
    if (this.bankText != null) {
      json[r'bankText'] = this.bankText;
    } else {
      json[r'bankText'] = null;
    }
    json[r'canEdit'] = this.canEdit;
    json[r'acrossSpaces'] = this.acrossSpaces;
    if (this.split != null) {
      json[r'split'] = this.split;
    } else {
      json[r'split'] = null;
    }
    if (this.family != null) {
      json[r'family'] = this.family;
    } else {
      json[r'family'] = null;
    }
    if (this.parts != null) {
      json[r'parts'] = this.parts;
    } else {
      json[r'parts'] = null;
    }
    json[r'people'] = this.people;
    if (this.reward != null) {
      json[r'reward'] = this.reward;
    } else {
      json[r'reward'] = null;
    }
    if (this.loanPayment != null) {
      json[r'loanPayment'] = this.loanPayment;
    } else {
      json[r'loanPayment'] = null;
    }
    if (this.refundOf != null) {
      json[r'refundOf'] = this.refundOf;
    } else {
      json[r'refundOf'] = null;
    }
    json[r'refunded'] = this.refunded;
    json[r'needsReview'] = this.needsReview;
    json[r'tags'] = this.tags;
    json[r'files'] = this.files;
    return json;
  }

  /// Returns a new [Transaction] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Transaction? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Transaction[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Transaction[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "Transaction[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "Transaction[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "Transaction[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "Transaction[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "Transaction[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "Transaction[description]" has a null value in JSON.');
        assert(json.containsKey(r'type'), 'Required key "Transaction[type]" is missing from JSON.');
        assert(json[r'type'] != null, 'Required key "Transaction[type]" has a null value in JSON.');
        assert(json.containsKey(r'category'), 'Required key "Transaction[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "Transaction[category]" has a null value in JSON.');
        assert(json.containsKey(r'account'), 'Required key "Transaction[account]" is missing from JSON.');
        assert(json[r'account'] != null, 'Required key "Transaction[account]" has a null value in JSON.');
        assert(json.containsKey(r'accountId'), 'Required key "Transaction[accountId]" is missing from JSON.');
        assert(json[r'accountId'] != null, 'Required key "Transaction[accountId]" has a null value in JSON.');
        assert(json.containsKey(r'targetId'), 'Required key "Transaction[targetId]" is missing from JSON.');
        assert(json[r'targetId'] != null, 'Required key "Transaction[targetId]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "Transaction[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "Transaction[amount]" has a null value in JSON.');
        assert(json.containsKey(r'foreign'), 'Required key "Transaction[foreign]" is missing from JSON.');
        assert(json.containsKey(r'received'), 'Required key "Transaction[received]" is missing from JSON.');
        assert(json.containsKey(r'addedBy'), 'Required key "Transaction[addedBy]" is missing from JSON.');
        assert(json[r'addedBy'] != null, 'Required key "Transaction[addedBy]" has a null value in JSON.');
        assert(json.containsKey(r'addedByName'), 'Required key "Transaction[addedByName]" is missing from JSON.');
        assert(json[r'addedByName'] != null, 'Required key "Transaction[addedByName]" has a null value in JSON.');
        assert(json.containsKey(r'bankText'), 'Required key "Transaction[bankText]" is missing from JSON.');
        assert(json.containsKey(r'canEdit'), 'Required key "Transaction[canEdit]" is missing from JSON.');
        assert(json[r'canEdit'] != null, 'Required key "Transaction[canEdit]" has a null value in JSON.');
        assert(json.containsKey(r'acrossSpaces'), 'Required key "Transaction[acrossSpaces]" is missing from JSON.');
        assert(json[r'acrossSpaces'] != null, 'Required key "Transaction[acrossSpaces]" has a null value in JSON.');
        assert(json.containsKey(r'split'), 'Required key "Transaction[split]" is missing from JSON.');
        assert(json.containsKey(r'family'), 'Required key "Transaction[family]" is missing from JSON.');
        assert(json.containsKey(r'parts'), 'Required key "Transaction[parts]" is missing from JSON.');
        assert(json.containsKey(r'people'), 'Required key "Transaction[people]" is missing from JSON.');
        assert(json[r'people'] != null, 'Required key "Transaction[people]" has a null value in JSON.');
        assert(json.containsKey(r'loanPayment'), 'Required key "Transaction[loanPayment]" is missing from JSON.');
        assert(json.containsKey(r'refundOf'), 'Required key "Transaction[refundOf]" is missing from JSON.');
        assert(json.containsKey(r'refunded'), 'Required key "Transaction[refunded]" is missing from JSON.');
        assert(json[r'refunded'] != null, 'Required key "Transaction[refunded]" has a null value in JSON.');
        assert(json.containsKey(r'needsReview'), 'Required key "Transaction[needsReview]" is missing from JSON.');
        assert(json[r'needsReview'] != null, 'Required key "Transaction[needsReview]" has a null value in JSON.');
        assert(json.containsKey(r'tags'), 'Required key "Transaction[tags]" is missing from JSON.');
        assert(json[r'tags'] != null, 'Required key "Transaction[tags]" has a null value in JSON.');
        assert(json.containsKey(r'files'), 'Required key "Transaction[files]" is missing from JSON.');
        assert(json[r'files'] != null, 'Required key "Transaction[files]" has a null value in JSON.');
        return true;
      }());

      return Transaction(
        id: mapValueOfType<String>(json, r'id')!,
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        type: TransactionType.fromJson(json[r'type'])!,
        category: mapValueOfType<String>(json, r'category')!,
        account: mapValueOfType<String>(json, r'account')!,
        accountId: mapValueOfType<String>(json, r'accountId')!,
        targetId: mapValueOfType<String>(json, r'targetId')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        foreign: ForeignAmount.fromJson(json[r'foreign']),
        received: ForeignAmount.fromJson(json[r'received']),
        addedBy: AddedBy.fromJson(json[r'addedBy'])!,
        addedByName: mapValueOfType<String>(json, r'addedByName')!,
        bankText: mapValueOfType<String>(json, r'bankText'),
        canEdit: mapValueOfType<bool>(json, r'canEdit')!,
        acrossSpaces: mapValueOfType<bool>(json, r'acrossSpaces')!,
        split: TransactionSplit.fromJson(json[r'split']),
        family: mapValueOfType<String>(json, r'family'),
        parts: EntryPart.listFromJson(json[r'parts']),
        people: json[r'people'] is Iterable
            ? (json[r'people'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        reward: TransactionReward.fromJson(json[r'reward']),
        loanPayment: TransactionLoanPayment.fromJson(json[r'loanPayment']),
        refundOf: RefundedExpense.fromJson(json[r'refundOf']),
        refunded: mapValueOfType<int>(json, r'refunded')!,
        needsReview: mapValueOfType<bool>(json, r'needsReview')!,
        tags: json[r'tags'] is Iterable ? (json[r'tags'] as Iterable).cast<String>().toList(growable: false) : const [],
        files: mapValueOfType<int>(json, r'files')!,
      );
    }
    return null;
  }

  static List<Transaction> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Transaction>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Transaction.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Transaction> mapFromJson(dynamic json) {
    final map = <String, Transaction>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Transaction.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Transaction-objects as value to a dart map
  static Map<String, List<Transaction>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Transaction>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Transaction.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'spaceId',
    'date',
    'description',
    'type',
    'category',
    'account',
    'accountId',
    'targetId',
    'amount',
    'foreign',
    'received',
    'addedBy',
    'addedByName',
    'bankText',
    'canEdit',
    'acrossSpaces',
    'split',
    'family',
    'parts',
    'people',
    'loanPayment',
    'refundOf',
    'refunded',
    'needsReview',
    'tags',
    'files',
  };
}
