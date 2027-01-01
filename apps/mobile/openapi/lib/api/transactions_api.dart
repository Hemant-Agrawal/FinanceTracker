//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class TransactionsApi {
  TransactionsApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Add an expense, income or transfer
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [NewTransactionInput] newTransactionInput (required):
  Future<Response> addTransactionWithHttpInfo(
    NewTransactionInput newTransactionInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions';

    // ignore: prefer_final_locals
    Object? postBody = newTransactionInput;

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

  /// Add an expense, income or transfer
  ///
  /// Parameters:
  ///
  /// * [NewTransactionInput] newTransactionInput (required):
  Future<CreatedTransaction?> addTransaction(
    NewTransactionInput newTransactionInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addTransactionWithHttpInfo(
      newTransactionInput,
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
        'CreatedTransaction',
      ) as CreatedTransaction;
    }
    return null;
  }

  /// Delete a transaction
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> deleteTransactionWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions/{id}'.replaceAll('{id}', id);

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

  /// Delete a transaction
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> deleteTransaction(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await deleteTransactionWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// What is left this month, what is due, and the newest transactions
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
  Future<Response> getTodayWithHttpInfo(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/today';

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

  /// What is left this month, what is due, and the newest transactions
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<TodaySummary?> getToday(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await getTodayWithHttpInfo(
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
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'TodaySummary',
      ) as TodaySummary;
    }
    return null;
  }

  /// Tags of one space or all of them
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listTagsWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/tags';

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

  /// Tags of one space or all of them
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Tag>?> listTags({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listTagsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Tag>') as List).cast<Tag>().toList(growable: false);
    }
    return null;
  }

  /// One page of transactions, the newest first
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] search:
  ///
  /// * [EntryTypeFilter] type:
  ///
  /// * [List<String>] category:
  ///   Only these categories, by their exact names.
  ///
  /// * [List<String>] account:
  ///   Only these accounts by their ids, on either side.
  ///
  /// * [int] min:
  ///   Smallest amount in whole paise, whether money came or went.
  ///
  /// * [int] max:
  ///   Largest amount in whole paise, whether money came or went.
  ///
  /// * [List<TransactionMark>] only:
  ///   Only what is special in one of these ways.
  ///
  /// * [String] searchCategories:
  ///   Categories that fit the search too, separated by commas.
  ///
  /// * [List<String>] tag:
  ///   Only with one of these tags.
  ///
  /// * [bool] review:
  ///   Only what still waits for a look.
  ///
  /// * [String] from:
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] to:
  ///   Last day to include, as YYYY-MM-DD.
  ///
  /// * [SortKey] sort:
  ///
  /// * [SortDirection] direction:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  Future<Response> listTransactionsWithHttpInfo({
    String? space,
    String? search,
    EntryTypeFilter? type,
    List<String>? category,
    List<String>? account,
    int? min,
    int? max,
    List<TransactionMark>? only,
    String? searchCategories,
    List<String>? tag,
    bool? review,
    String? from,
    String? to,
    SortKey? sort,
    SortDirection? direction,
    int? page,
    int? pageSize,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    if (search != null) {
      queryParams.addAll(_queryParams('', 'search', search));
    }
    if (type != null) {
      queryParams.addAll(_queryParams('', 'type', type));
    }
    if (category != null) {
      queryParams.addAll(_queryParams('multi', 'category', category));
    }
    if (account != null) {
      queryParams.addAll(_queryParams('multi', 'account', account));
    }
    if (min != null) {
      queryParams.addAll(_queryParams('', 'min', min));
    }
    if (max != null) {
      queryParams.addAll(_queryParams('', 'max', max));
    }
    if (only != null) {
      queryParams.addAll(_queryParams('multi', 'only', only));
    }
    if (searchCategories != null) {
      queryParams.addAll(_queryParams('', 'searchCategories', searchCategories));
    }
    if (tag != null) {
      queryParams.addAll(_queryParams('multi', 'tag', tag));
    }
    if (review != null) {
      queryParams.addAll(_queryParams('', 'review', review));
    }
    if (from != null) {
      queryParams.addAll(_queryParams('', 'from', from));
    }
    if (to != null) {
      queryParams.addAll(_queryParams('', 'to', to));
    }
    if (sort != null) {
      queryParams.addAll(_queryParams('', 'sort', sort));
    }
    if (direction != null) {
      queryParams.addAll(_queryParams('', 'direction', direction));
    }
    if (page != null) {
      queryParams.addAll(_queryParams('', 'page', page));
    }
    if (pageSize != null) {
      queryParams.addAll(_queryParams('', 'pageSize', pageSize));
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

  /// One page of transactions, the newest first
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] search:
  ///
  /// * [EntryTypeFilter] type:
  ///
  /// * [List<String>] category:
  ///   Only these categories, by their exact names.
  ///
  /// * [List<String>] account:
  ///   Only these accounts by their ids, on either side.
  ///
  /// * [int] min:
  ///   Smallest amount in whole paise, whether money came or went.
  ///
  /// * [int] max:
  ///   Largest amount in whole paise, whether money came or went.
  ///
  /// * [List<TransactionMark>] only:
  ///   Only what is special in one of these ways.
  ///
  /// * [String] searchCategories:
  ///   Categories that fit the search too, separated by commas.
  ///
  /// * [List<String>] tag:
  ///   Only with one of these tags.
  ///
  /// * [bool] review:
  ///   Only what still waits for a look.
  ///
  /// * [String] from:
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] to:
  ///   Last day to include, as YYYY-MM-DD.
  ///
  /// * [SortKey] sort:
  ///
  /// * [SortDirection] direction:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  Future<TransactionPage?> listTransactions({
    String? space,
    String? search,
    EntryTypeFilter? type,
    List<String>? category,
    List<String>? account,
    int? min,
    int? max,
    List<TransactionMark>? only,
    String? searchCategories,
    List<String>? tag,
    bool? review,
    String? from,
    String? to,
    SortKey? sort,
    SortDirection? direction,
    int? page,
    int? pageSize,
    Future<void>? abortTrigger,
  }) async {
    final response = await listTransactionsWithHttpInfo(
      space: space,
      search: search,
      type: type,
      category: category,
      account: account,
      min: min,
      max: max,
      only: only,
      searchCategories: searchCategories,
      tag: tag,
      review: review,
      from: from,
      to: to,
      sort: sort,
      direction: direction,
      page: page,
      pageSize: pageSize,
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
        'TransactionPage',
      ) as TransactionPage;
    }
    return null;
  }

  /// Take a tag off everything that has it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeTagWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/tags/{id}'.replaceAll('{id}', id);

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

  /// Take a tag off everything that has it
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeTag(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeTagWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Rename a tag
  ///
  /// With the name of another tag, the two become one.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [TagInput] tagInput (required):
  Future<Response> renameTagWithHttpInfo(
    String id,
    TagInput tagInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/tags/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = tagInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'PATCH',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Rename a tag
  ///
  /// With the name of another tag, the two become one.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [TagInput] tagInput (required):
  Future<void> renameTag(
    String id,
    TagInput tagInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await renameTagWithHttpInfo(
      id,
      tagInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Say that a transaction paid a loan, or that it did not
  ///
  /// A `kind` of null takes back what was said.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [LoanPaymentInput] loanPaymentInput (required):
  Future<Response> setLoanPaymentWithHttpInfo(
    String id,
    LoanPaymentInput loanPaymentInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions/{id}/loan-payment'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = loanPaymentInput;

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

  /// Say that a transaction paid a loan, or that it did not
  ///
  /// A `kind` of null takes back what was said.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [LoanPaymentInput] loanPaymentInput (required):
  Future<void> setLoanPayment(
    String id,
    LoanPaymentInput loanPaymentInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setLoanPaymentWithHttpInfo(
      id,
      loanPaymentInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Count an own expense for a family
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [FamilyInput] familyInput (required):
  Future<Response> shareWithFamilyWithHttpInfo(
    String id,
    FamilyInput familyInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions/{id}/family'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = familyInput;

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

  /// Count an own expense for a family
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [FamilyInput] familyInput (required):
  Future<void> shareWithFamily(
    String id,
    FamilyInput familyInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await shareWithFamilyWithHttpInfo(
      id,
      familyInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Make it an own expense again
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> takeBackFromFamilyWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions/{id}/family'.replaceAll('{id}', id);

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

  /// Make it an own expense again
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> takeBackFromFamily(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await takeBackFromFamilyWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Replace a transaction
  ///
  /// Send every field again, also those that stay the same. Only tags stay when they are left out.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [TransactionInput] transactionInput (required):
  Future<Response> updateTransactionWithHttpInfo(
    String id,
    TransactionInput transactionInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/transactions/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = transactionInput;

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

  /// Replace a transaction
  ///
  /// Send every field again, also those that stay the same. Only tags stay when they are left out.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [TransactionInput] transactionInput (required):
  Future<void> updateTransaction(
    String id,
    TransactionInput transactionInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await updateTransactionWithHttpInfo(
      id,
      transactionInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
