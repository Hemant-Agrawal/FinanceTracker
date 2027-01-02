//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class QueryParam {
  const QueryParam(this.name, this.value);

  final String name;
  final String value;

  @override
  String toString() => '${Uri.encodeQueryComponent(name)}=${Uri.encodeQueryComponent(value)}';
}

// Ported from the Java version.
Iterable<QueryParam> _queryParams(
  String collectionFormat,
  String name,
  dynamic value,
) {
  // Assertions to run in debug mode only.
  assert(name.isNotEmpty, 'Parameter cannot be an empty string.');

  final params = <QueryParam>[];

  if (value is List) {
    if (collectionFormat == 'multi') {
      return value.map(
        (dynamic v) => QueryParam(name, parameterToString(v)),
      );
    }

    // Default collection format is 'csv'.
    if (collectionFormat.isEmpty) {
      collectionFormat = 'csv'; // ignore: parameter_assignments
    }

    final delimiter = _delimiters[collectionFormat] ?? ',';

    params.add(QueryParam(
      name,
      value.map<dynamic>(parameterToString).join(delimiter),
    ));
  } else if (value != null) {
    params.add(QueryParam(name, parameterToString(value)));
  }

  return params;
}

/// Format the given parameter object into a [String].
String parameterToString(dynamic value) {
  if (value == null) {
    return '';
  }
  if (value is DateTime) {
    return value.toUtc().toIso8601String();
  }
  if (value is AccountHolds) {
    return AccountHoldsTypeTransformer().encode(value).toString();
  }
  if (value is AccountKind) {
    return AccountKindTypeTransformer().encode(value).toString();
  }
  if (value is AddedBy) {
    return AddedByTypeTransformer().encode(value).toString();
  }
  if (value is AiAccess) {
    return AiAccessTypeTransformer().encode(value).toString();
  }
  if (value is AiRequestStatus) {
    return AiRequestStatusTypeTransformer().encode(value).toString();
  }
  if (value is ApiAccess) {
    return ApiAccessTypeTransformer().encode(value).toString();
  }
  if (value is AssetKind) {
    return AssetKindTypeTransformer().encode(value).toString();
  }
  if (value is BankFindingKind) {
    return BankFindingKindTypeTransformer().encode(value).toString();
  }
  if (value is BillKind) {
    return BillKindTypeTransformer().encode(value).toString();
  }
  if (value is Broker) {
    return BrokerTypeTransformer().encode(value).toString();
  }
  if (value is CardGoalKind) {
    return CardGoalKindTypeTransformer().encode(value).toString();
  }
  if (value is CardGoalPeriod) {
    return CardGoalPeriodTypeTransformer().encode(value).toString();
  }
  if (value is CardGroup) {
    return CardGroupTypeTransformer().encode(value).toString();
  }
  if (value is CardLook) {
    return CardLookTypeTransformer().encode(value).toString();
  }
  if (value is CardMeasure) {
    return CardMeasureTypeTransformer().encode(value).toString();
  }
  if (value is CardSource) {
    return CardSourceTypeTransformer().encode(value).toString();
  }
  if (value is CardSplit) {
    return CardSplitTypeTransformer().encode(value).toString();
  }
  if (value is CardType) {
    return CardTypeTypeTransformer().encode(value).toString();
  }
  if (value is CardUnit) {
    return CardUnitTypeTransformer().encode(value).toString();
  }
  if (value is CategoryKind) {
    return CategoryKindTypeTransformer().encode(value).toString();
  }
  if (value is ChangedVia) {
    return ChangedViaTypeTransformer().encode(value).toString();
  }
  if (value is ChartRange) {
    return ChartRangeTypeTransformer().encode(value).toString();
  }
  if (value is CurrencyCode) {
    return CurrencyCodeTypeTransformer().encode(value).toString();
  }
  if (value is DashboardPeriod) {
    return DashboardPeriodTypeTransformer().encode(value).toString();
  }
  if (value is DashboardSpacing) {
    return DashboardSpacingTypeTransformer().encode(value).toString();
  }
  if (value is DashboardWidth) {
    return DashboardWidthTypeTransformer().encode(value).toString();
  }
  if (value is DateOrder) {
    return DateOrderTypeTransformer().encode(value).toString();
  }
  if (value is DematStatus) {
    return DematStatusTypeTransformer().encode(value).toString();
  }
  if (value is EntryType) {
    return EntryTypeTypeTransformer().encode(value).toString();
  }
  if (value is EntryTypeFilter) {
    return EntryTypeFilterTypeTransformer().encode(value).toString();
  }
  if (value is ExpectedKind) {
    return ExpectedKindTypeTransformer().encode(value).toString();
  }
  if (value is Frequency) {
    return FrequencyTypeTransformer().encode(value).toString();
  }
  if (value is GmailProblem) {
    return GmailProblemTypeTransformer().encode(value).toString();
  }
  if (value is GroupKind) {
    return GroupKindTypeTransformer().encode(value).toString();
  }
  if (value is HandoverState) {
    return HandoverStateTypeTransformer().encode(value).toString();
  }
  if (value is HoldingEntryType) {
    return HoldingEntryTypeTypeTransformer().encode(value).toString();
  }
  if (value is HoldingKind) {
    return HoldingKindTypeTransformer().encode(value).toString();
  }
  if (value is ImportAction) {
    return ImportActionTypeTransformer().encode(value).toString();
  }
  if (value is ImportStatus) {
    return ImportStatusTypeTransformer().encode(value).toString();
  }
  if (value is LinkKind) {
    return LinkKindTypeTransformer().encode(value).toString();
  }
  if (value is LoanPaymentKind) {
    return LoanPaymentKindTypeTransformer().encode(value).toString();
  }
  if (value is MailedStatus) {
    return MailedStatusTypeTransformer().encode(value).toString();
  }
  if (value is MessageDoubt) {
    return MessageDoubtTypeTransformer().encode(value).toString();
  }
  if (value is MilestoneKind) {
    return MilestoneKindTypeTransformer().encode(value).toString();
  }
  if (value is MoneyDirection) {
    return MoneyDirectionTypeTransformer().encode(value).toString();
  }
  if (value is NetWorthKey) {
    return NetWorthKeyTypeTransformer().encode(value).toString();
  }
  if (value is NewAccountKind) {
    return NewAccountKindTypeTransformer().encode(value).toString();
  }
  if (value is NewWalletKind) {
    return NewWalletKindTypeTransformer().encode(value).toString();
  }
  if (value is NotificationCategory) {
    return NotificationCategoryTypeTransformer().encode(value).toString();
  }
  if (value is OwnMoneyState) {
    return OwnMoneyStateTypeTransformer().encode(value).toString();
  }
  if (value is PaymentStatus) {
    return PaymentStatusTypeTransformer().encode(value).toString();
  }
  if (value is PrepaymentKeep) {
    return PrepaymentKeepTypeTransformer().encode(value).toString();
  }
  if (value is ReadingStatus) {
    return ReadingStatusTypeTransformer().encode(value).toString();
  }
  if (value is ReportPeriod) {
    return ReportPeriodTypeTransformer().encode(value).toString();
  }
  if (value is RewardEntryKind) {
    return RewardEntryKindTypeTransformer().encode(value).toString();
  }
  if (value is RewardKind) {
    return RewardKindTypeTransformer().encode(value).toString();
  }
  if (value is ServerRole) {
    return ServerRoleTypeTransformer().encode(value).toString();
  }
  if (value is SharedEntryKind) {
    return SharedEntryKindTypeTransformer().encode(value).toString();
  }
  if (value is SortDirection) {
    return SortDirectionTypeTransformer().encode(value).toString();
  }
  if (value is SortKey) {
    return SortKeyTypeTransformer().encode(value).toString();
  }
  if (value is SpaceKind) {
    return SpaceKindTypeTransformer().encode(value).toString();
  }
  if (value is SpaceRole) {
    return SpaceRoleTypeTransformer().encode(value).toString();
  }
  if (value is StatementAccountKind) {
    return StatementAccountKindTypeTransformer().encode(value).toString();
  }
  if (value is StatementDoubt) {
    return StatementDoubtTypeTransformer().encode(value).toString();
  }
  if (value is TaxKind) {
    return TaxKindTypeTransformer().encode(value).toString();
  }
  if (value is TransactionMark) {
    return TransactionMarkTypeTransformer().encode(value).toString();
  }
  if (value is TransactionType) {
    return TransactionTypeTypeTransformer().encode(value).toString();
  }
  if (value is VaultAction) {
    return VaultActionTypeTransformer().encode(value).toString();
  }
  if (value is VaultKind) {
    return VaultKindTypeTransformer().encode(value).toString();
  }
  if (value is WorthOf) {
    return WorthOfTypeTransformer().encode(value).toString();
  }
  return value.toString();
}

/// Returns the decoded body as UTF-8 if the given headers indicate an 'application/json'
/// content type. Otherwise, returns the decoded body as decoded by dart:http package.
Future<String> _decodeBodyBytes(Response response) async {
  final contentType = response.headers['content-type'];
  return contentType != null && contentType.toLowerCase().startsWith('application/json')
      ? response.bodyBytes.isEmpty
          ? ''
          : utf8.decode(response.bodyBytes)
      : response.body;
}

/// Returns a valid [T] value found at the specified Map [key], null otherwise.
T? mapValueOfType<T>(dynamic map, String key) {
  final dynamic value = map is Map ? map[key] : null;
  if (T == double && value is int) {
    return value.toDouble() as T;
  }
  return value is T ? value : null;
}

/// Returns a valid Map<K, V> found at the specified Map [key], null otherwise.
Map<K, V>? mapCastOfType<K, V>(dynamic map, String key) {
  final dynamic value = map is Map ? map[key] : null;
  return value is Map ? value.cast<K, V>() : null;
}

/// Returns a valid [DateTime] found at the specified Map [key], null otherwise.
DateTime? mapDateTime(dynamic map, String key, [String? pattern]) {
  final dynamic value = map is Map ? map[key] : null;
  if (value != null) {
    int? millis;
    if (value is int) {
      millis = value;
    } else if (value is String) {
      if (_isEpochMarker(pattern)) {
        millis = int.tryParse(value);
      } else {
        return DateTime.tryParse(value);
      }
    }
    if (millis != null) {
      return DateTime.fromMillisecondsSinceEpoch(millis, isUtc: true);
    }
  }
  return null;
}
