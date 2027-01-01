//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class WealthApi {
  WealthApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Add something owned or a loan
  ///
  /// The `target` is either an account that holds nothing yet, or a new one.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [AssetInput] assetInput (required):
  Future<Response> addAssetWithHttpInfo(
    AssetInput assetInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets';

    // ignore: prefer_final_locals
    Object? postBody = assetInput;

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

  /// Add something owned or a loan
  ///
  /// The `target` is either an account that holds nothing yet, or a new one.
  ///
  /// Parameters:
  ///
  /// * [AssetInput] assetInput (required):
  Future<CreatedAsset?> addAsset(
    AssetInput assetInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addAssetWithHttpInfo(
      assetInput,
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
        'CreatedAsset',
      ) as CreatedAsset;
    }
    return null;
  }

  /// Add a purchase, sale, split, bonus or dividend by hand
  ///
  /// The `target` is either a `holdingId`, or an `accountId` and `symbol` for a new stock. Buying and selling need `units` and `price`, a split or bonus `from` and `to`, and a payout the `amount`.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [HandInput] handInput (required):
  Future<Response> addHoldingEntryWithHttpInfo(
    HandInput handInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/entries';

    // ignore: prefer_final_locals
    Object? postBody = handInput;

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

  /// Add a purchase, sale, split, bonus or dividend by hand
  ///
  /// The `target` is either a `holdingId`, or an `accountId` and `symbol` for a new stock. Buying and selling need `units` and `price`, a split or bonus `from` and `to`, and a payout the `amount`.
  ///
  /// Parameters:
  ///
  /// * [HandInput] handInput (required):
  Future<void> addHoldingEntry(
    HandInput handInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addHoldingEntryWithHttpInfo(
      handInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// What paying extra would save. Changes nothing
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PrepaymentInput] prepaymentInput (required):
  Future<Response> checkPrepaymentWithHttpInfo(
    String id,
    PrepaymentInput prepaymentInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/loans/{id}/prepayment'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = prepaymentInput;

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

  /// What paying extra would save. Changes nothing
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PrepaymentInput] prepaymentInput (required):
  Future<PrepaymentAnswer?> checkPrepayment(
    String id,
    PrepaymentInput prepaymentInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await checkPrepaymentWithHttpInfo(
      id,
      prepaymentInput,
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
        'PrepaymentAnswer',
      ) as PrepaymentAnswer;
    }
    return null;
  }

  /// Mark it as closed or paid off
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CloseInput] closeInput (required):
  Future<Response> closeAssetWithHttpInfo(
    String id,
    CloseInput closeInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}/close'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = closeInput;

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

  /// Mark it as closed or paid off
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CloseInput] closeInput (required):
  Future<void> closeAsset(
    String id,
    CloseInput closeInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await closeAssetWithHttpInfo(
      id,
      closeInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// What selling now would cost in tax. An estimate
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [TaxKind] kind:
  ///
  /// * [int] incomeRate:
  ///   Income tax rate in hundredths of a percent, for debt funds.
  ///
  /// * [int] used:
  ///   Long-term gains already taken this financial year, in whole paise.
  ///
  /// * [int] amount:
  ///   In whole paise.
  Future<Response> getHoldingTaxWithHttpInfo(
    String id,
    String today, {
    TaxKind? kind,
    int? incomeRate,
    int? used,
    int? amount,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/holdings/{id}/tax'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    queryParams.addAll(_queryParams('', 'today', today));
    if (kind != null) {
      queryParams.addAll(_queryParams('', 'kind', kind));
    }
    if (incomeRate != null) {
      queryParams.addAll(_queryParams('', 'incomeRate', incomeRate));
    }
    if (used != null) {
      queryParams.addAll(_queryParams('', 'used', used));
    }
    if (amount != null) {
      queryParams.addAll(_queryParams('', 'amount', amount));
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

  /// What selling now would cost in tax. An estimate
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [TaxKind] kind:
  ///
  /// * [int] incomeRate:
  ///   Income tax rate in hundredths of a percent, for debt funds.
  ///
  /// * [int] used:
  ///   Long-term gains already taken this financial year, in whole paise.
  ///
  /// * [int] amount:
  ///   In whole paise.
  Future<TaxEstimate?> getHoldingTax(
    String id,
    String today, {
    TaxKind? kind,
    int? incomeRate,
    int? used,
    int? amount,
    Future<void>? abortTrigger,
  }) async {
    final response = await getHoldingTaxWithHttpInfo(
      id,
      today,
      kind: kind,
      incomeRate: incomeRate,
      used: used,
      amount: amount,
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
        'TaxEstimate',
      ) as TaxEstimate;
    }
    return null;
  }

  /// What is owned and what is owed, by kind
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> getNetWorthWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/net-worth';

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

  /// What is owned and what is owed, by kind
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<NetWorth?> getNetWorth({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await getNetWorthWithHttpInfo(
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
        'NetWorth',
      ) as NetWorth;
    }
    return null;
  }

  /// What everything was worth over time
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
  ///
  /// * [int] months:
  ///   How many months back, when no `range` is given.
  ///
  /// * [WorthOf] of_:
  ///   Everything, or only investments or loans.
  ///
  /// * [ChartRange] range:
  ///   Days spread evenly over this time, instead of whole months.
  ///
  /// * [String] account:
  ///   Only these accounts by their ids, on either side.
  ///
  /// * [String] holding:
  ///   Only this fund or stock, by its id.
  Future<Response> getNetWorthHistoryWithHttpInfo(
    String today, {
    String? space,
    int? months,
    WorthOf? of_,
    ChartRange? range,
    String? account,
    String? holding,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/net-worth/history';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    if (months != null) {
      queryParams.addAll(_queryParams('', 'months', months));
    }
    queryParams.addAll(_queryParams('', 'today', today));
    if (of_ != null) {
      queryParams.addAll(_queryParams('', 'of', of_));
    }
    if (range != null) {
      queryParams.addAll(_queryParams('', 'range', range));
    }
    if (account != null) {
      queryParams.addAll(_queryParams('', 'account', account));
    }
    if (holding != null) {
      queryParams.addAll(_queryParams('', 'holding', holding));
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

  /// What everything was worth over time
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [int] months:
  ///   How many months back, when no `range` is given.
  ///
  /// * [WorthOf] of_:
  ///   Everything, or only investments or loans.
  ///
  /// * [ChartRange] range:
  ///   Days spread evenly over this time, instead of whole months.
  ///
  /// * [String] account:
  ///   Only these accounts by their ids, on either side.
  ///
  /// * [String] holding:
  ///   Only this fund or stock, by its id.
  Future<List<NetWorthPoint>?> getNetWorthHistory(
    String today, {
    String? space,
    int? months,
    WorthOf? of_,
    ChartRange? range,
    String? account,
    String? holding,
    Future<void>? abortTrigger,
  }) async {
    final response = await getNetWorthHistoryWithHttpInfo(
      today,
      space: space,
      months: months,
      of_: of_,
      range: range,
      account: account,
      holding: holding,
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
      return (await apiClient.deserializeAsync(responseBody, 'List<NetWorthPoint>') as List)
          .cast<NetWorthPoint>()
          .toList(growable: false);
    }
    return null;
  }

  /// Mutual funds and stocks, and what everything invested is worth
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> getPortfolioWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments';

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

  /// Mutual funds and stocks, and what everything invested is worth
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Portfolio?> getPortfolio({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await getPortfolioWithHttpInfo(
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
        'Portfolio',
      ) as Portfolio;
    }
    return null;
  }

  /// Every value someone entered, the newest first
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listAssetValuesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}/values'.replaceAll('{id}', id);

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

  /// Every value someone entered, the newest first
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<AssetValue>?> listAssetValues(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listAssetValuesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<AssetValue>') as List)
          .cast<AssetValue>()
          .toList(growable: false);
    }
    return null;
  }

  /// Deposits, property, loans and everything else whose value is typed in
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listAssetsWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets';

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

  /// Deposits, property, loans and everything else whose value is typed in
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Asset>?> listAssets({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listAssetsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Asset>') as List)
          .cast<Asset>()
          .toList(growable: false);
    }
    return null;
  }

  /// Purchases, sales and payouts of a fund or stock
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listHoldingEntriesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/holdings/{id}'.replaceAll('{id}', id);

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

  /// Purchases, sales and payouts of a fund or stock
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<HoldingEntry>?> listHoldingEntries(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listHoldingEntriesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<HoldingEntry>') as List)
          .cast<HoldingEntry>()
          .toList(growable: false);
    }
    return null;
  }

  /// What was paid into a loan
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listLoanPaymentsWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/loans/{id}/payments'.replaceAll('{id}', id);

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

  /// What was paid into a loan
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<LoanPayment>?> listLoanPayments(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listLoanPaymentsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<LoanPayment>') as List)
          .cast<LoanPayment>()
          .toList(growable: false);
    }
    return null;
  }

  /// Every EMI that is still to come
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<Response> listLoanStepsWithHttpInfo(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/loans/{id}/steps'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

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

  /// Every EMI that is still to come
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<List<LoanStep>?> listLoanSteps(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listLoanStepsWithHttpInfo(
      id,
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
      return (await apiClient.deserializeAsync(responseBody, 'List<LoanStep>') as List)
          .cast<LoanStep>()
          .toList(growable: false);
    }
    return null;
  }

  /// Loans, what they still cost, and what could be paid extra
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
  Future<Response> listLoansWithHttpInfo(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/loans';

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

  /// Loans, what they still cost, and what could be paid extra
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<LoansPage?> listLoans(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listLoansWithHttpInfo(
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
        'LoansPage',
      ) as LoansPage;
    }
    return null;
  }

  /// Remove what is known about it. Its account stays
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeAssetWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}'.replaceAll('{id}', id);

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

  /// Remove what is known about it. Its account stays
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeAsset(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeAssetWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove the value of a day
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] date (required):
  Future<Response> removeAssetValueWithHttpInfo(
    String id,
    String date, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}/values/{date}'.replaceAll('{id}', id).replaceAll('{date}', date);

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

  /// Remove the value of a day
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] date (required):
  Future<void> removeAssetValue(
    String id,
    String date, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeAssetValueWithHttpInfo(
      id,
      date,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove what was added by hand
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] entryId (required):
  Future<Response> removeHoldingEntryWithHttpInfo(
    String id,
    String entryId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path =
        r'/api/investments/holdings/{id}/entries/{entryId}'.replaceAll('{id}', id).replaceAll('{entryId}', entryId);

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

  /// Remove what was added by hand
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] entryId (required):
  Future<void> removeHoldingEntry(
    String id,
    String entryId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeHoldingEntryWithHttpInfo(
      id,
      entryId,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Take closing back
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> reopenAssetWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}/reopen'.replaceAll('{id}', id);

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

  /// Take closing back
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> reopenAsset(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await reopenAssetWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Enter what it is worth, or still owed, on a day
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AssetValueInput] assetValueInput (required):
  Future<Response> setAssetValueWithHttpInfo(
    String id,
    AssetValueInput assetValueInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}/values'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = assetValueInput;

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

  /// Enter what it is worth, or still owed, on a day
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AssetValueInput] assetValueInput (required):
  Future<void> setAssetValue(
    String id,
    AssetValueInput assetValueInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setAssetValueWithHttpInfo(
      id,
      assetValueInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Enter prices of stocks
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PricesInput] pricesInput (required):
  Future<Response> setPricesWithHttpInfo(
    PricesInput pricesInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/prices';

    // ignore: prefer_final_locals
    Object? postBody = pricesInput;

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

  /// Enter prices of stocks
  ///
  /// Parameters:
  ///
  /// * [PricesInput] pricesInput (required):
  Future<void> setPrices(
    PricesInput pricesInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setPricesWithHttpInfo(
      pricesInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Replace the kind, rate and dates
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AssetDetailsInput] assetDetailsInput (required):
  Future<Response> updateAssetWithHttpInfo(
    String id,
    AssetDetailsInput assetDetailsInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/assets/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = assetDetailsInput;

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

  /// Replace the kind, rate and dates
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AssetDetailsInput] assetDetailsInput (required):
  Future<void> updateAsset(
    String id,
    AssetDetailsInput assetDetailsInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await updateAssetWithHttpInfo(
      id,
      assetDetailsInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
