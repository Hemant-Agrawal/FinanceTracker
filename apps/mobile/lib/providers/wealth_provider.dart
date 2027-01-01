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
  (ref, (String?, ChartRange) asked) => ref.watch(wealthServiceProvider).history(asked.$1, asked.$2, Day.today()),
);
