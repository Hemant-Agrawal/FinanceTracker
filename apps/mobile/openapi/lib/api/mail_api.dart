//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class MailApi {
  MailApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Say that it was imported by hand, or leave it out
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CloseStatementInput] closeStatementInput (required):
  Future<Response> closeMailedStatementWithHttpInfo(
    String id,
    CloseStatementInput closeStatementInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/statements/{id}/close'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = closeStatementInput;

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

  /// Say that it was imported by hand, or leave it out
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CloseStatementInput] closeStatementInput (required):
  Future<void> closeMailedStatement(
    String id,
    CloseStatementInput closeStatementInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await closeMailedStatementWithHttpInfo(
      id,
      closeStatementInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// The PDF, still protected by its password
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> fetchMailedStatementWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/statements/{id}/file'.replaceAll('{id}', id);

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

  /// The PDF, still protected by its password
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<MultipartFile?> fetchMailedStatement(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await fetchMailedStatementWithHttpInfo(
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
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'MultipartFile',
      ) as MultipartFile;
    }
    return null;
  }

  /// Finish it with the address Google opened
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [GmailAnswerInput] gmailAnswerInput (required):
  Future<Response> finishGmailWithHttpInfo(
    GmailAnswerInput gmailAnswerInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/finish';

    // ignore: prefer_final_locals
    Object? postBody = gmailAnswerInput;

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

  /// Finish it with the address Google opened
  ///
  /// Parameters:
  ///
  /// * [GmailAnswerInput] gmailAnswerInput (required):
  Future<void> finishGmail(
    GmailAnswerInput gmailAnswerInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await finishGmailWithHttpInfo(
      gmailAnswerInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// The Gmail this person connected
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> getGmailWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail';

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

  /// The Gmail this person connected
  Future<Gmail?> getGmail({
    Future<void>? abortTrigger,
  }) async {
    final response = await getGmailWithHttpInfo(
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
        'Gmail',
      ) as Gmail;
    }
    return null;
  }

  /// Investment statements found in the mail that were not imported yet
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listMailedStatementsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/statements';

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

  /// Investment statements found in the mail that were not imported yet
  Future<List<MailedStatement>?> listMailedStatements({
    Future<void>? abortTrigger,
  }) async {
    final response = await listMailedStatementsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<MailedStatement>') as List)
          .cast<MailedStatement>()
          .toList(growable: false);
    }
    return null;
  }

  /// Say what is new, missing or odd in one
  ///
  /// `rows` are the lines of the PDF, without personal details. Nothing is imported: each statement waits until the person has seen what it changes.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DematRowsInput] dematRowsInput (required):
  Future<Response> readMailedStatementWithHttpInfo(
    String id,
    DematRowsInput dematRowsInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/statements/{id}/read'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = dematRowsInput;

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

  /// Say what is new, missing or odd in one
  ///
  /// `rows` are the lines of the PDF, without personal details. Nothing is imported: each statement waits until the person has seen what it changes.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DematRowsInput] dematRowsInput (required):
  Future<StatementReading?> readMailedStatement(
    String id,
    DematRowsInput dematRowsInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await readMailedStatementWithHttpInfo(
      id,
      dematRowsInput,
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
        'StatementReading',
      ) as StatementReading;
    }
    return null;
  }

  /// Disconnect it. What was read stays
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> removeGmailWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail';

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

  /// Disconnect it. What was read stays
  Future<void> removeGmail({
    Future<void>? abortTrigger,
  }) async {
    final response = await removeGmailWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// The page where Google asks for a yes
  ///
  /// Google then opens an address on which nothing answers. It goes to `finishGmail`.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [GmailInput] gmailInput (required):
  Future<Response> startGmailWithHttpInfo(
    GmailInput gmailInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail';

    // ignore: prefer_final_locals
    Object? postBody = gmailInput;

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

  /// The page where Google asks for a yes
  ///
  /// Google then opens an address on which nothing answers. It goes to `finishGmail`.
  ///
  /// Parameters:
  ///
  /// * [GmailInput] gmailInput (required):
  Future<WebAddress?> startGmail(
    GmailInput gmailInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await startGmailWithHttpInfo(
      gmailInput,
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
        'WebAddress',
      ) as WebAddress;
    }
    return null;
  }

  /// Look for new mail now
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> syncGmailWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/gmail/sync';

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

  /// Look for new mail now
  Future<void> syncGmail({
    Future<void>? abortTrigger,
  }) async {
    final response = await syncGmailWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
