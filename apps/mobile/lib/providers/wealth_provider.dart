import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/wealth_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final wealthServiceProvider = Provider.autoDispose((ref) => WealthService(ref.watch(signedInProvider).api));

/// Of one space, or of all of them when empty.
final netWorthProvider = FutureProvider.autoDispose.family(
  (ref, String? spaceId) => ref.watch(wealthServiceProvider).netWorth(spaceId),
);

final worthHistoryProvider = FutureProvider.autoDispose.family(
  (ref, (WorthQuery, ChartRange) asked) => ref.watch(wealthServiceProvider).history(asked.$1, asked.$2, Day.today()),
);

/// Everything with a value that is typed in, loans too, of every space.
final assetsProvider = FutureProvider.autoDispose((ref) => ref.watch(wealthServiceProvider).assets());

final assetValuesProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(wealthServiceProvider).assetValues(accountId),
);

/// Of one space, or of all of them when empty.
final portfolioProvider = FutureProvider.autoDispose.family(
  (ref, String? spaceId) => ref.watch(wealthServiceProvider).portfolio(spaceId),
);

final holdingEntriesProvider = FutureProvider.autoDispose.family(
  (ref, String holdingId) => ref.watch(wealthServiceProvider).holdingEntries(holdingId),
);

final taxProvider = FutureProvider.autoDispose.family(
  (ref, TaxQuery query) => ref.watch(wealthServiceProvider).tax(query),
);

/// Of one space, or of all of them when empty.
final loansProvider = FutureProvider.autoDispose.family(
  (ref, String? spaceId) => ref.watch(wealthServiceProvider).loans(spaceId),
);

/// Every EMI to come.
final loanStepsProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(wealthServiceProvider).loanSteps(accountId),
);

final loanPaymentsProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(wealthServiceProvider).loanPayments(accountId),
);

final prepaymentProvider = FutureProvider.autoDispose.family(
  (ref, ExtraPayment extra) => ref.watch(wealthServiceProvider).checkPrepayment(extra),
);
