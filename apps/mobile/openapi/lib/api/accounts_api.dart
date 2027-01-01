//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AccountsApi {
  AccountsApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Add an account with what is in it
  ///
  /// A balance below zero is what someone owes, such as on a card.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [AccountInput] accountInput (required):
  Future<Response> addAccountWithHttpInfo(
    AccountInput accountInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts';

    // ignore: prefer_final_locals
    Object? postBody = accountInput;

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

  /// Add an account with what is in it
  ///
  /// A balance below zero is what someone owes, such as on a card.
  ///
  /// Parameters:
  ///
  /// * [AccountInput] accountInput (required):
  Future<Added?> addAccount(
    AccountInput accountInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addAccountWithHttpInfo(
      accountInput,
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
        'Added',
      ) as Added;
    }
    return null;
  }

  /// What the app has at the end of a day, to compare with the bank
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] date (required):
  Future<Response> getAccountBalanceWithHttpInfo(
    String id,
    String date, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/balance'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    queryParams.addAll(_queryParams('', 'date', date));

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

  /// What the app has at the end of a day, to compare with the bank
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] date (required):
  Future<Reconciliation?> getAccountBalance(
    String id,
    String date, {
    Future<void>? abortTrigger,
  }) async {
    final response = await getAccountBalanceWithHttpInfo(
      id,
      date,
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
        'Reconciliation',
      ) as Reconciliation;
    }
    return null;
  }

  /// Accounts and what is in them
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<Response> listAccountsWithHttpInfo({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts';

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

  /// Accounts and what is in them
  ///
  /// Parameters:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<Account>?> listAccounts({
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listAccountsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Account>') as List)
          .cast<Account>()
          .toList(growable: false);
    }
    return null;
  }

  /// Currencies an account can have, and their newest daily rates
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listCurrenciesWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/currencies';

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

  /// Currencies an account can have, and their newest daily rates
  Future<List<Currency>?> listCurrencies({
    Future<void>? abortTrigger,
  }) async {
    final response = await listCurrenciesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Currency>') as List)
          .cast<Currency>()
          .toList(growable: false);
    }
    return null;
  }

  /// Lock everything up to a day on which the app and the bank agree
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [LockInput] lockInput (required):
  Future<Response> lockAccountWithHttpInfo(
    String id,
    LockInput lockInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/lock'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = lockInput;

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

  /// Lock everything up to a day on which the app and the bank agree
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [LockInput] lockInput (required):
  Future<void> lockAccount(
    String id,
    LockInput lockInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await lockAccountWithHttpInfo(
      id,
      lockInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Say by which last digits bank messages name an account
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [EndingsInput] endingsInput (required):
  Future<Response> setAccountEndingsWithHttpInfo(
    String id,
    EndingsInput endingsInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/endings'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = endingsInput;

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

  /// Say by which last digits bank messages name an account
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [EndingsInput] endingsInput (required):
  Future<void> setAccountEndings(
    String id,
    EndingsInput endingsInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setAccountEndingsWithHttpInfo(
      id,
      endingsInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Change what one unit of the currency of an account is worth
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RateInput] rateInput (required):
  Future<Response> setAccountRateWithHttpInfo(
    String id,
    RateInput rateInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/rate'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = rateInput;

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

  /// Change what one unit of the currency of an account is worth
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RateInput] rateInput (required):
  Future<void> setAccountRate(
    String id,
    RateInput rateInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setAccountRateWithHttpInfo(
      id,
      rateInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Set what is in a wallet now
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CashInput] cashInput (required):
  Future<Response> setCashWithHttpInfo(
    String id,
    CashInput cashInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/cash'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = cashInput;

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

  /// Set what is in a wallet now
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CashInput] cashInput (required):
  Future<void> setCash(
    String id,
    CashInput cashInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setCashWithHttpInfo(
      id,
      cashInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Let older transactions of an account be changed again
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> unlockAccountWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/accounts/{id}/lock'.replaceAll('{id}', id);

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

  /// Let older transactions of an account be changed again
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> unlockAccount(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await unlockAccountWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
