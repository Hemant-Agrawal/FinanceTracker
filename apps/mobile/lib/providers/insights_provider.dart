import 'dart:convert';

import 'package:flutter/foundation.dart' show immutable;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/services/insights_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final insightsServiceProvider = Provider.autoDispose((ref) => InsightsService(ref.watch(signedInProvider).api));

/// The month or year a day is in, for one space or all of them.
typedef ReportQuestion = ({ReportPeriod period, Day day, String? spaceId});

final reportProvider = FutureProvider.autoDispose.family(
  (ref, ReportQuestion asked) =>
      ref.watch(insightsServiceProvider).report(asked.period, asked.day, spaceId: asked.spaceId),
);

final dashboardsProvider = FutureProvider.autoDispose((ref) => ref.watch(insightsServiceProvider).dashboards());

/// A dashboard as it is on the screen, and the states before it.
@immutable
class DashboardDraft {
  const DashboardDraft(this.dashboard, {this.past = const [], this.failure});

  final Dashboard dashboard;
  final List<Dashboard> past;

  /// Why the last change is not saved.
  final Object? failure;
}

/// Each change is saved right away, one after the other, so nothing is lost when the page is left. Undo saves the state
/// before. The same as in apps/web/src/dashboards/use-draft.ts.
class DashboardNotifier extends AsyncNotifier<DashboardDraft> {
  DashboardNotifier(this.id);

  static const _mostSteps = 50;

  final String id;
  late int _version;
  Dashboard? _wanted;
  bool _isSaving = false;

  @override
  Future<DashboardDraft> build() async {
    _wanted = null;
    final saved = await ref.watch(insightsServiceProvider).dashboard(id);
    _version = saved.version;
    return DashboardDraft(saved);
  }

  Future<void> change(void Function(Dashboard dashboard) change) {
    final now = state.requireValue;
    final skipped = now.past.length < _mostSteps ? 0 : 1;
    return _show(now.dashboard.changed(change), [...now.past.skip(skipped), now.dashboard]);
  }

  Future<void> undo() async {
    final past = state.requireValue.past;
    if (past.isNotEmpty) await _show(past.last, past.sublist(0, past.length - 1));
  }

  Future<void> retry() => _save(state.requireValue.dashboard);

  Future<void> _show(Dashboard dashboard, List<Dashboard> past) {
    state = AsyncData(DashboardDraft(dashboard, past: past, failure: state.requireValue.failure));
    return _save(dashboard);
  }

  Future<void> _save(Dashboard dashboard) async {
    _wanted = dashboard;
    if (_isSaving) return;
    _isSaving = true;
    // Someone can leave the page before it is saved.
    final link = ref.keepAlive();
    final service = ref.read(insightsServiceProvider);
    Object? failure;
    try {
      // Only the newest counts. What was changed while one was on its way is sent after it.
      while (_wanted != null) {
        final sending = _wanted!;
        _wanted = null;
        _version = await service.saveDashboard(sending, _version);
      }
    } on Exception catch (problem) {
      failure = problem;
    } finally {
      _isSaving = false;
      link.close();
    }
    if (!ref.mounted) return;
    final now = state.requireValue;
    state = AsyncData(DashboardDraft(now.dashboard, past: now.past, failure: failure));
    // The name can be another one now.
    ref.invalidate(dashboardsProvider);
  }
}

final dashboardProvider = AsyncNotifierProvider.autoDispose.family<DashboardNotifier, DashboardDraft, String>(
  DashboardNotifier.new,
);

/// The numbers of a card. Asked for with what is sent, as JSON, so the same question is only asked once.
final cardDataProvider = FutureProvider.autoDispose.family(
  (ref, String question) => ref.watch(insightsServiceProvider).card(CardQuestionInput.fromJson(jsonDecode(question))!),
);

final bankCheckProvider = FutureProvider.autoDispose((ref) => ref.watch(insightsServiceProvider).bankCheck());
