//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportsApi {
  ImportsApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// What importing it with these choices would add
  ///
  /// Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [WalletChoicesInput] walletChoicesInput (required):
  Future<Response> checkWalletWithHttpInfo(
    WalletChoicesInput walletChoicesInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/wallet/check';

    // ignore: prefer_final_locals
    Object? postBody = walletChoicesInput;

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

  /// What importing it with these choices would add
  ///
  /// Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [WalletChoicesInput] walletChoicesInput (required):
  Future<WalletCheck?> checkWallet(
    WalletChoicesInput walletChoicesInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await checkWalletWithHttpInfo(
      walletChoicesInput,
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
        'WalletCheck',
      ) as WalletCheck;
    }
    return null;
  }

  /// What this server can read by itself or with AI
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> getFileReaderWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/reader';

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

  /// What this server can read by itself or with AI
  Future<Readers?> getFileReader({
    Future<void>? abortTrigger,
  }) async {
    final response = await getFileReaderWithHttpInfo(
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
        'Readers',
      ) as Readers;
    }
    return null;
  }

  /// Import the funds that were chosen
  ///
  /// `indexes` come from the preview.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [CasImportInput] casImportInput (required):
  Future<Response> importCasWithHttpInfo(
    CasImportInput casImportInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements';

    // ignore: prefer_final_locals
    Object? postBody = casImportInput;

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

  /// Import the funds that were chosen
  ///
  /// `indexes` come from the preview.
  ///
  /// Parameters:
  ///
  /// * [CasImportInput] casImportInput (required):
  Future<CasResult?> importCas(
    CasImportInput casImportInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await importCasWithHttpInfo(
      casImportInput,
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
        'CasResult',
      ) as CasResult;
    }
    return null;
  }

  /// Import one demat account of a CAS
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [DematInput] dematInput (required):
  Future<Response> importDematWithHttpInfo(
    DematInput dematInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements/demat';

    // ignore: prefer_final_locals
    Object? postBody = dematInput;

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

  /// Import one demat account of a CAS
  ///
  /// Parameters:
  ///
  /// * [DematInput] dematInput (required):
  Future<DematResult?> importDemat(
    DematInput dematInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await importDematWithHttpInfo(
      dematInput,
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
        'DematResult',
      ) as DematResult;
    }
    return null;
  }

  /// Import the stocks that were chosen
  ///
  /// `keys` come from the preview.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TradesImportInput] tradesImportInput (required):
  Future<Response> importTradesWithHttpInfo(
    TradesImportInput tradesImportInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/trades';

    // ignore: prefer_final_locals
    Object? postBody = tradesImportInput;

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

  /// Import the stocks that were chosen
  ///
  /// `keys` come from the preview.
  ///
  /// Parameters:
  ///
  /// * [TradesImportInput] tradesImportInput (required):
  Future<TradesResult?> importTrades(
    TradesImportInput tradesImportInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await importTradesWithHttpInfo(
      tradesImportInput,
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
        'TradesResult',
      ) as TradesResult;
    }
    return null;
  }

  /// Import it. Undo it like a statement
  ///
  /// `addAnyway` are lines that the check called similar.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [WalletInput] walletInput (required):
  Future<Response> importWalletWithHttpInfo(
    WalletInput walletInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/wallet';

    // ignore: prefer_final_locals
    Object? postBody = walletInput;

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

  /// Import it. Undo it like a statement
  ///
  /// `addAnyway` are lines that the check called similar.
  ///
  /// Parameters:
  ///
  /// * [WalletInput] walletInput (required):
  Future<ImportResult?> importWallet(
    WalletInput walletInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await importWalletWithHttpInfo(
      walletInput,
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
        'ImportResult',
      ) as ImportResult;
    }
    return null;
  }

  /// CAS statements of funds that were imported, newest first
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listCasImportsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements';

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

  /// CAS statements of funds that were imported, newest first
  Future<List<PastHoldingImport>?> listCasImports({
    Future<void>? abortTrigger,
  }) async {
    final response = await listCasImportsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<PastHoldingImport>') as List)
          .cast<PastHoldingImport>()
          .toList(growable: false);
    }
    return null;
  }

  /// What was imported so far, newest first
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listImportsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports';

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

  /// What was imported so far, newest first
  Future<List<ImportBatch>?> listImports({
    Future<void>? abortTrigger,
  }) async {
    final response = await listImportsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<ImportBatch>') as List)
          .cast<ImportBatch>()
          .toList(growable: false);
    }
    return null;
  }

  /// Trades and demat statements that were imported, newest first
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listTradeImportsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/trades';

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

  /// Trades and demat statements that were imported, newest first
  Future<List<PastHoldingImport>?> listTradeImports({
    Future<void>? abortTrigger,
  }) async {
    final response = await listTradeImportsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<PastHoldingImport>') as List)
          .cast<PastHoldingImport>()
          .toList(growable: false);
    }
    return null;
  }

  /// The funds in a CAS, and what of it is new
  ///
  /// `rows` are the lines of the PDF, without personal details. Funds go into `accountId`, or into `newAccount`, which the import then makes. Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [CasInput] casInput (required):
  Future<Response> previewCasWithHttpInfo(
    CasInput casInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements/preview';

    // ignore: prefer_final_locals
    Object? postBody = casInput;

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

  /// The funds in a CAS, and what of it is new
  ///
  /// `rows` are the lines of the PDF, without personal details. Funds go into `accountId`, or into `newAccount`, which the import then makes. Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [CasInput] casInput (required):
  Future<CasPreview?> previewCas(
    CasInput casInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await previewCasWithHttpInfo(
      casInput,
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
        'CasPreview',
      ) as CasPreview;
    }
    return null;
  }

  /// What importing one demat account of a CAS would change
  ///
  /// Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [DematInput] dematInput (required):
  Future<Response> previewDematWithHttpInfo(
    DematInput dematInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements/demat/preview';

    // ignore: prefer_final_locals
    Object? postBody = dematInput;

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

  /// What importing one demat account of a CAS would change
  ///
  /// Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [DematInput] dematInput (required):
  Future<DematPreview?> previewDemat(
    DematInput dematInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await previewDematWithHttpInfo(
      dematInput,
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
        'DematPreview',
      ) as DematPreview;
    }
    return null;
  }

  /// What a statement holds, and what of it is new
  ///
  /// `text` is the statement as CSV. Send either `accountId` or `newAccount`, for a bank account or card that is not here yet. Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PreviewInput] previewInput (required):
  Future<Response> previewImportWithHttpInfo(
    PreviewInput previewInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/preview';

    // ignore: prefer_final_locals
    Object? postBody = previewInput;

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

  /// What a statement holds, and what of it is new
  ///
  /// `text` is the statement as CSV. Send either `accountId` or `newAccount`, for a bank account or card that is not here yet. Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [PreviewInput] previewInput (required):
  Future<ImportPreview?> previewImport(
    PreviewInput previewInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await previewImportWithHttpInfo(
      previewInput,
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
        'ImportPreview',
      ) as ImportPreview;
    }
    return null;
  }

  /// The stocks in the file of a broker, and what of it is new
  ///
  /// `text` is the file as CSV. `extras` are what the person added because it is missing there. Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TradesInput] tradesInput (required):
  Future<Response> previewTradesWithHttpInfo(
    TradesInput tradesInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/trades/preview';

    // ignore: prefer_final_locals
    Object? postBody = tradesInput;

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

  /// The stocks in the file of a broker, and what of it is new
  ///
  /// `text` is the file as CSV. `extras` are what the person added because it is missing there. Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [TradesInput] tradesInput (required):
  Future<TradePreview?> previewTrades(
    TradesInput tradesInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await previewTradesWithHttpInfo(
      tradesInput,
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
        'TradePreview',
      ) as TradePreview;
    }
    return null;
  }

  /// The demat accounts and folios in a CAS from NSDL or CDSL
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [DematRowsInput] dematRowsInput (required):
  Future<Response> readDematWithHttpInfo(
    DematRowsInput dematRowsInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/statements/demat/read';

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

  /// The demat accounts and folios in a CAS from NSDL or CDSL
  ///
  /// Parameters:
  ///
  /// * [DematRowsInput] dematRowsInput (required):
  Future<DematStatement?> readDemat(
    DematRowsInput dematRowsInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await readDematWithHttpInfo(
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
        'DematStatement',
      ) as DematStatement;
    }
    return null;
  }

  /// Have AI read one part of a statement
  ///
  /// Sends the part to the model an admin set up, so ask the person first.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ReadPartInput] readPartInput (required):
  Future<Response> readPartWithHttpInfo(
    ReadPartInput readPartInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/read';

    // ignore: prefer_final_locals
    Object? postBody = readPartInput;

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

  /// Have AI read one part of a statement
  ///
  /// Sends the part to the model an admin set up, so ask the person first.
  ///
  /// Parameters:
  ///
  /// * [ReadPartInput] readPartInput (required):
  Future<ReadResult?> readPart(
    ReadPartInput readPartInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await readPartWithHttpInfo(
      readPartInput,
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
        'ReadResult',
      ) as ReadResult;
    }
    return null;
  }

  /// The accounts and categories in a file of Wallet by BudgetBakers
  ///
  /// `text` is the file as CSV. Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [WalletFileInput] walletFileInput (required):
  Future<Response> readWalletWithHttpInfo(
    WalletFileInput walletFileInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/wallet/read';

    // ignore: prefer_final_locals
    Object? postBody = walletFileInput;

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

  /// The accounts and categories in a file of Wallet by BudgetBakers
  ///
  /// `text` is the file as CSV. Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [WalletFileInput] walletFileInput (required):
  Future<WalletFile?> readWallet(
    WalletFileInput walletFileInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await readWalletWithHttpInfo(
      walletFileInput,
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
        'WalletFile',
      ) as WalletFile;
    }
    return null;
  }

  /// Import the rows that were chosen
  ///
  /// With `newAccount` the account is made together with its rows, and undoing the import removes it again.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ImportInput] importInput (required):
  Future<Response> runImportWithHttpInfo(
    ImportInput importInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports';

    // ignore: prefer_final_locals
    Object? postBody = importInput;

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

  /// Import the rows that were chosen
  ///
  /// With `newAccount` the account is made together with its rows, and undoing the import removes it again.
  ///
  /// Parameters:
  ///
  /// * [ImportInput] importInput (required):
  Future<ImportResult?> runImport(
    ImportInput importInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await runImportWithHttpInfo(
      importInput,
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
        'ImportResult',
      ) as ImportResult;
    }
    return null;
  }

  /// Find the text in a picture, on the server
  ///
  /// The words and their places, as JSON. Only the reader of files inside the apps looks into it.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PictureInput] pictureInput (required):
  Future<Response> scanPictureWithHttpInfo(
    PictureInput pictureInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/scan';

    // ignore: prefer_final_locals
    Object? postBody = pictureInput;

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

  /// Find the text in a picture, on the server
  ///
  /// The words and their places, as JSON. Only the reader of files inside the apps looks into it.
  ///
  /// Parameters:
  ///
  /// * [PictureInput] pictureInput (required):
  Future<MultipartFile?> scanPicture(
    PictureInput pictureInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await scanPictureWithHttpInfo(
      pictureInput,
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

  /// The category a payment most likely has
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [SuggestInput] suggestInput (required):
  Future<Response> suggestCategoryWithHttpInfo(
    SuggestInput suggestInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/suggest';

    // ignore: prefer_final_locals
    Object? postBody = suggestInput;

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

  /// The category a payment most likely has
  ///
  /// Parameters:
  ///
  /// * [SuggestInput] suggestInput (required):
  Future<SuggestedCategory?> suggestCategory(
    SuggestInput suggestInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await suggestCategoryWithHttpInfo(
      suggestInput,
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
        'SuggestedCategory',
      ) as SuggestedCategory;
    }
    return null;
  }

  /// Take everything back that an import of funds or stocks added
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> undoHoldingImportWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/investments/imports/{id}'.replaceAll('{id}', id);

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

  /// Take everything back that an import of funds or stocks added
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> undoHoldingImport(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await undoHoldingImportWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Take everything back that came in with an import
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> undoImportWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/imports/{id}'.replaceAll('{id}', id);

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

  /// Take everything back that came in with an import
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> undoImport(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await undoImportWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
