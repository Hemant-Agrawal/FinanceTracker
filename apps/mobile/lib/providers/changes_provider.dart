import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/providers/assistants_provider.dart';
import 'package:richebutler/providers/brokers_provider.dart';
import 'package:richebutler/providers/files_provider.dart';
import 'package:richebutler/providers/handover_provider.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/insights_provider.dart';
import 'package:richebutler/providers/mail_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/people_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/review_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/sorting_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/services/assistants_service.dart';
import 'package:richebutler/services/brokers_service.dart';
import 'package:richebutler/services/files_service.dart';
import 'package:richebutler/services/handover_service.dart';
import 'package:richebutler/services/import_service.dart';
import 'package:richebutler/services/insights_service.dart';
import 'package:richebutler/services/mail_service.dart';
import 'package:richebutler/services/money_service.dart';
import 'package:richebutler/services/people_service.dart';
import 'package:richebutler/services/person_service.dart';
import 'package:richebutler/services/planning_service.dart';
import 'package:richebutler/services/review_service.dart';
import 'package:richebutler/services/rewards_service.dart';
import 'package:richebutler/services/sorting_service.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/services/vault_service.dart';
import 'package:richebutler/services/wealth_service.dart';

/// Changes something on the server, then has everything that could show it asked for again. One payment moves
/// balances, budgets, bills, goals and net worth, so there is one list for all of them. What no page shows is not
/// asked for.
class Changes {
  const Changes(this._ref);

  final Ref _ref;

  Future<void> money(Future<void> Function(MoneyService service) change) =>
      _run(change(_ref.read(moneyServiceProvider)));

  Future<void> planning(Future<void> Function(PlanningService service) change) =>
      _run(change(_ref.read(planningServiceProvider)));

  Future<void> wealth(Future<void> Function(WealthService service) change) =>
      _run(change(_ref.read(wealthServiceProvider)));

  Future<void> vault(Future<void> Function(VaultService service) change) =>
      _run(change(_ref.read(vaultServiceProvider)));

  Future<void> rewards(Future<void> Function(RewardsService service) change) =>
      _run(change(_ref.read(rewardsServiceProvider)));

  Future<void> splitting(Future<void> Function(SplittingService service) change) =>
      _run(change(_ref.read(splittingServiceProvider)));

  Future<void> handover(Future<void> Function(HandoverService service) change) =>
      _run(change(_ref.read(handoverServiceProvider)));

  Future<void> insights(Future<void> Function(InsightsService service) change) =>
      _run(change(_ref.read(insightsServiceProvider)));

  Future<void> review(Future<void> Function(ReviewService service) change) =>
      _run(change(_ref.read(reviewServiceProvider)));

  Future<void> files(Future<void> Function(FilesService service) change) =>
      _run(change(_ref.read(filesServiceProvider)));

  Future<void> imports(Future<void> Function(ImportService service) change) =>
      _run(change(_ref.read(importServiceProvider)));

  Future<void> brokers(Future<void> Function(BrokersService service) change) =>
      _run(change(_ref.read(brokersServiceProvider)));

  Future<void> mail(Future<void> Function(MailService service) change) => _run(change(_ref.read(mailServiceProvider)));

  Future<void> sorting(Future<void> Function(SortingService service) change) =>
      _run(change(_ref.read(sortingServiceProvider)));

  /// An approved change of an assistant is one of the money too.
  Future<void> assistants(Future<void> Function(AssistantsService service) change) =>
      _run(change(_ref.read(assistantsServiceProvider)));

  /// What someone set about themselves is part of who they are.
  Future<void> person(Future<void> Function(PersonService service) change) async {
    await _run(change(_ref.read(personServiceProvider)));
    await refreshPerson();
  }

  /// Who is in a space also decides which spaces someone has.
  Future<void> people(Future<void> Function(PeopleService service) change) async {
    await _run(change(_ref.read(peopleServiceProvider)));
    await refreshPerson();
  }

  /// Asks again who is signed in, which spaces they have and what they set.
  Future<void> refreshPerson() async {
    try {
      await _ref.read(sessionProvider.notifier).refresh();
    } on RequestFailure {
      // The change itself was made. Pulling the page down asks again.
      return;
    }
  }

  Future<void> _run(Future<void> change) async {
    await change;
    for (final provider in [
      todayProvider,
      accountsProvider,
      balanceOnProvider,
      transactionsProvider,
      tagsProvider,
      categoriesProvider,
      allCategoriesProvider,
      budgetsProvider,
      usualSpendingProvider,
      billsProvider,
      billMatchesProvider,
      calendarProvider,
      milestonesProvider,
      goalsProvider,
      goalEntriesProvider,
      netWorthProvider,
      worthHistoryProvider,
      assetsProvider,
      assetValuesProvider,
      portfolioProvider,
      holdingEntriesProvider,
      taxProvider,
      loansProvider,
      loanStepsProvider,
      loanPaymentsProvider,
      prepaymentProvider,
      vaultProvider,
      vaultAccessProvider,
      rewardsProvider,
      bestCardsProvider,
      cardOverviewProvider,
      rewardCyclesProvider,
      rewardEntriesProvider,
      groupsProvider,
      friendsProvider,
      groupProvider,
      sharedEntriesProvider,
      betweenProvider,
      moneyMatchesProvider,
      contactsProvider,
      membersProvider,
      invitationsProvider,
      requestsProvider,
      handoverProvider,
      reportProvider,
      cardDataProvider,
      bankCheckProvider,
      reviewCountProvider,
      unsureProvider,
      waitingMessagesProvider,
      attachmentsProvider,
      statementsProvider,
      statementOfProvider,
      filePasswordsProvider,
      pastImportsProvider,
      pastHoldingImportsProvider,
      brokersProvider,
      gmailProvider,
      mailedStatementsProvider,
      rulesProvider,
      messagePhonesProvider,
      historyProvider,
      assistantsProvider,
      aiRequestsProvider,
      apiKeysProvider,
      unreadProvider,
      notificationsProvider,
      ownPictureProvider,
    ]) {
      _ref.invalidate(provider);
    }
  }
}

final changesProvider = Provider(Changes.new);
