//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PlanningApi {
  PlanningApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Add a bill, SIP or expected income
  ///
  /// A SIP or card payment needs `toAccountId`, and everything else a `category`.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [BillInput] billInput (required):
  Future<Response> addBillWithHttpInfo(
    BillInput billInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills';

    // ignore: prefer_final_locals
    Object? postBody = billInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Add a bill, SIP or expected income
  ///
  /// A SIP or card payment needs `toAccountId`, and everything else a `category`.
  ///
  /// Parameters:
  ///
  /// * [BillInput] billInput (required):
  Future<void> addBill(
    BillInput billInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addBillWithHttpInfo(
      billInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Add a goal
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [NewGoalInput] newGoalInput (required):
  Future<Response> addGoalWithHttpInfo(
    NewGoalInput newGoalInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals';

    // ignore: prefer_final_locals
    Object? postBody = newGoalInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Add a goal
  ///
  /// Parameters:
  ///
  /// * [NewGoalInput] newGoalInput (required):
  Future<void> addGoal(
    NewGoalInput newGoalInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addGoalWithHttpInfo(
      newGoalInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Write down what was put aside or taken out
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [GoalEntryInput] goalEntryInput (required):
  Future<Response> addGoalEntryWithHttpInfo(
    String id,
    GoalEntryInput goalEntryInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}/entries'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = goalEntryInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Write down what was put aside or taken out
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [GoalEntryInput] goalEntryInput (required):
  Future<void> addGoalEntry(
    String id,
    GoalEntryInput goalEntryInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addGoalEntryWithHttpInfo(
      id,
      goalEntryInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Try out a purchase next to everything that is planned. Changes nothing
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PurchaseInput] purchaseInput (required):
  Future<Response> checkPurchaseWithHttpInfo(
    PurchaseInput purchaseInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/calendar/purchase';

    // ignore: prefer_final_locals
    Object? postBody = purchaseInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Try out a purchase next to everything that is planned. Changes nothing
  ///
  /// Parameters:
  ///
  /// * [PurchaseInput] purchaseInput (required):
  Future<PurchaseCheck?> checkPurchase(
    PurchaseInput purchaseInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await checkPurchaseWithHttpInfo(
      purchaseInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'PurchaseCheck',
      ) as PurchaseCheck;
    }
    return null;
  }

  /// Mark a goal as finished, or open it again
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [FinishedInput] finishedInput (required):
  Future<Response> finishGoalWithHttpInfo(
    String id,
    FinishedInput finishedInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}/finished'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = finishedInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'PUT',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Mark a goal as finished, or open it again
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [FinishedInput] finishedInput (required):
  Future<void> finishGoal(
    String id,
    FinishedInput finishedInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await finishGoalWithHttpInfo(
      id,
      finishedInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// What came, what is planned, and whether it is enough
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] month (required):
  ///   As YYYY-MM.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [bool] everyday:
  ///   Counts usual spending without bills too.
  ///
  /// * [String] week:
  ///   Any day of a week, to see that week instead of the month.
  Future<Response> getCalendarWithHttpInfo(
    String month,
    String today, {
    String? space,
    bool? everyday,
    String? week,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/calendar';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    queryParams.addAll(_queryParams('', 'month', month));
    queryParams.addAll(_queryParams('', 'today', today));
    if (everyday != null) {
      queryParams.addAll(_queryParams('', 'everyday', everyday));
    }
    if (week != null) {
      queryParams.addAll(_queryParams('', 'week', week));
    }

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// What came, what is planned, and whether it is enough
  ///
  /// Parameters:
  ///
  /// * [String] month (required):
  ///   As YYYY-MM.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [bool] everyday:
  ///   Counts usual spending without bills too.
  ///
  /// * [String] week:
  ///   Any day of a week, to see that week instead of the month.
  Future<CalendarMonth?> getCalendar(
    String month,
    String today, {
    String? space,
    bool? everyday,
    String? week,
    Future<void>? abortTrigger,
  }) async {
    final response = await getCalendarWithHttpInfo(
      month,
      today,
      space: space,
      everyday: everyday,
      week: week,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'CalendarMonth',
      ) as CalendarMonth;
    }
    return null;
  }

  /// Transactions that look like the next payment
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listBillMatchesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}/matches'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Transactions that look like the next payment
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<BillMatch>?> listBillMatches(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listBillMatchesWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<BillMatch>') as List)
          .cast<BillMatch>()
          .toList(growable: false);
    }
    return null;
  }

  /// Bills, SIPs and expected income
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listBillsWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Bills, SIPs and expected income
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Bill>?> listBills({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listBillsWithHttpInfo(
      space: space,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<Bill>') as List)
          .cast<Bill>()
          .toList(growable: false);
    }
    return null;
  }

  /// Budgets, with what was spent this month
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listBudgetsWithHttpInfo(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/budgets';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    queryParams.addAll(_queryParams('', 'today', today));

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Budgets, with what was spent this month
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Budget>?> listBudgets(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listBudgetsWithHttpInfo(
      today,
      space: space,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<Budget>') as List)
          .cast<Budget>()
          .toList(growable: false);
    }
    return null;
  }

  /// What was put aside by hand
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listGoalEntriesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}/entries'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// What was put aside by hand
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<GoalEntry>?> listGoalEntries(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listGoalEntriesWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<GoalEntry>') as List)
          .cast<GoalEntry>()
          .toList(growable: false);
    }
    return null;
  }

  /// Goals and what is saved for them
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listGoalsWithHttpInfo(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    queryParams.addAll(_queryParams('', 'today', today));

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Goals and what is saved for them
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Goal>?> listGoals(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listGoalsWithHttpInfo(
      today,
      space: space,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<Goal>') as List)
          .cast<Goal>()
          .toList(growable: false);
    }
    return null;
  }

  /// What was achieved, such as a loan that is paid off
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] from (required):
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] to (required):
  ///   Last day to include, as YYYY-MM-DD.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listMilestonesWithHttpInfo(
    String from,
    String to,
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/calendar/milestones';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    queryParams.addAll(_queryParams('', 'from', from));
    queryParams.addAll(_queryParams('', 'to', to));
    queryParams.addAll(_queryParams('', 'today', today));

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// What was achieved, such as a loan that is paid off
  ///
  /// Parameters:
  ///
  /// * [String] from (required):
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] to (required):
  ///   Last day to include, as YYYY-MM-DD.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Milestone>?> listMilestones(
    String from,
    String to,
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listMilestonesWithHttpInfo(
      from,
      to,
      today,
      space: space,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<Milestone>') as List)
          .cast<Milestone>()
          .toList(growable: false);
    }
    return null;
  }

  /// What usually goes into each category in a month, to help choose a budget
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space (required):
  ///   `all`, or the id of a space.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<Response> listUsualSpendingWithHttpInfo(
    String space,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/budgets/usual';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    queryParams.addAll(_queryParams('', 'space', space));
    queryParams.addAll(_queryParams('', 'today', today));

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// What usually goes into each category in a month, to help choose a budget
  ///
  /// Parameters:
  ///
  /// * [String] space (required):
  ///   `all`, or the id of a space.
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<List<UsualSpending>?> listUsualSpending(
    String space,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listUsualSpendingWithHttpInfo(
      space,
      today,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<UsualSpending>') as List)
          .cast<UsualSpending>()
          .toList(growable: false);
    }
    return null;
  }

  /// Mark the payment of a day as done
  ///
  /// Either with `transactionId` for one that is there already, or with `amount`, `date` and `accountId` to add one.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PaymentInput] paymentInput (required):
  Future<Response> payBillWithHttpInfo(
    String id,
    PaymentInput paymentInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}/pay'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = paymentInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Mark the payment of a day as done
  ///
  /// Either with `transactionId` for one that is there already, or with `amount`, `date` and `accountId` to add one.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PaymentInput] paymentInput (required):
  Future<void> payBill(
    String id,
    PaymentInput paymentInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await payBillWithHttpInfo(
      id,
      paymentInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove a bill
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeBillWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Remove a bill
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeBill(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeBillWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove a budget
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeBudgetWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/budgets/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Remove a budget
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeBudget(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeBudgetWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Delete a goal and what was put aside by hand
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeGoalWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Delete a goal and what was put aside by hand
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeGoal(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeGoalWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove what was put aside by hand
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] entryId (required):
  Future<Response> removeGoalEntryWithHttpInfo(
    String id,
    String entryId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}/entries/{entryId}'.replaceAll('{id}', id).replaceAll('{entryId}', entryId);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Remove what was put aside by hand
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] entryId (required):
  Future<void> removeGoalEntry(
    String id,
    String entryId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeGoalEntryWithHttpInfo(
      id,
      entryId,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Bring back a bill that was removed
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> restoreBillWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}/restore'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Bring back a bill that was removed
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> restoreBill(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await restoreBillWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Set the monthly budget of a category, or of everything
  ///
  /// Replaces the one there is for the same. Here, a `category` of null is right: it stands for everything.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [BudgetInput] budgetInput (required):
  Future<Response> setBudgetWithHttpInfo(
    BudgetInput budgetInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/budgets';

    // ignore: prefer_final_locals
    Object? postBody = budgetInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'PUT',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Set the monthly budget of a category, or of everything
  ///
  /// Replaces the one there is for the same. Here, a `category` of null is right: it stands for everything.
  ///
  /// Parameters:
  ///
  /// * [BudgetInput] budgetInput (required):
  Future<void> setBudget(
    BudgetInput budgetInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setBudgetWithHttpInfo(
      budgetInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Skip the payment of a day
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DueDateInput] dueDateInput (required):
  Future<Response> skipPaymentWithHttpInfo(
    String id,
    DueDateInput dueDateInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}/skip'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = dueDateInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Skip the payment of a day
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DueDateInput] dueDateInput (required):
  Future<void> skipPayment(
    String id,
    DueDateInput dueDateInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await skipPaymentWithHttpInfo(
      id,
      dueDateInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Take back the last payment or skip
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DueDateInput] dueDateInput (required):
  Future<Response> undoPaymentWithHttpInfo(
    String id,
    DueDateInput dueDateInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}/undo'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = dueDateInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Take back the last payment or skip
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DueDateInput] dueDateInput (required):
  Future<void> undoPayment(
    String id,
    DueDateInput dueDateInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await undoPaymentWithHttpInfo(
      id,
      dueDateInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Replace a bill
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BillInput] billInput (required):
  Future<Response> updateBillWithHttpInfo(
    String id,
    BillInput billInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/bills/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = billInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'PUT',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Replace a bill
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BillInput] billInput (required):
  Future<void> updateBill(
    String id,
    BillInput billInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await updateBillWithHttpInfo(
      id,
      billInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Replace a goal
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [GoalInput] goalInput (required):
  Future<Response> updateGoalWithHttpInfo(
    String id,
    GoalInput goalInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/goals/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = goalInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'PUT',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Replace a goal
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [GoalInput] goalInput (required):
  Future<void> updateGoal(
    String id,
    GoalInput goalInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await updateGoalWithHttpInfo(
      id,
      goalInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
