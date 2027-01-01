//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class BrokersApi {
  BrokersApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Connect one to an investment account
  ///
  /// `key` and `secret` are needed for all but INDmoney. They are never sent back.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [BrokerInput] brokerInput (required):
  Future<Response> connectBrokerWithHttpInfo(
    BrokerInput brokerInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers';

    // ignore: prefer_final_locals
    Object? postBody = brokerInput;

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

  /// Connect one to an investment account
  ///
  /// `key` and `secret` are needed for all but INDmoney. They are never sent back.
  ///
  /// Parameters:
  ///
  /// * [BrokerInput] brokerInput (required):
  Future<Added?> connectBroker(
    BrokerInput brokerInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await connectBrokerWithHttpInfo(
      brokerInput,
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

  /// Delete the connection and its key. The shares stay
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> disconnectBrokerWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers/{id}'.replaceAll('{id}', id);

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

  /// Delete the connection and its key. The shares stay
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> disconnectBroker(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await disconnectBrokerWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Save them. Undo it like an import of holdings
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerCountInput] brokerCountInput (required):
  Future<Response> importBrokerWithHttpInfo(
    String id,
    BrokerCountInput brokerCountInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers/{id}/import'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = brokerCountInput;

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

  /// Save them. Undo it like an import of holdings
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerCountInput] brokerCountInput (required):
  Future<DematResult?> importBroker(
    String id,
    BrokerCountInput brokerCountInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await importBrokerWithHttpInfo(
      id,
      brokerCountInput,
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

  /// The brokers this person connected
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listBrokersWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers';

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

  /// The brokers this person connected
  Future<List<BrokerConnection>?> listBrokers({
    Future<void>? abortTrigger,
  }) async {
    final response = await listBrokersWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<BrokerConnection>') as List)
          .cast<BrokerConnection>()
          .toList(growable: false);
    }
    return null;
  }

  /// What saving them would change
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerCountInput] brokerCountInput (required):
  Future<Response> previewBrokerWithHttpInfo(
    String id,
    BrokerCountInput brokerCountInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers/{id}/preview'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = brokerCountInput;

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

  /// What saving them would change
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerCountInput] brokerCountInput (required):
  Future<DematPreview?> previewBroker(
    String id,
    BrokerCountInput brokerCountInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await previewBrokerWithHttpInfo(
      id,
      brokerCountInput,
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

  /// The shares at the broker
  ///
  /// `pass` is the code of the login, or a token the person copied. It works once. Nothing is saved.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerReadInput] brokerReadInput (required):
  Future<Response> readBrokerWithHttpInfo(
    String id,
    BrokerReadInput brokerReadInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers/{id}/read'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = brokerReadInput;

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

  /// The shares at the broker
  ///
  /// `pass` is the code of the login, or a token the person copied. It works once. Nothing is saved.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerReadInput] brokerReadInput (required):
  Future<BrokerReading?> readBroker(
    String id,
    BrokerReadInput brokerReadInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await readBrokerWithHttpInfo(
      id,
      brokerReadInput,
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
        'BrokerReading',
      ) as BrokerReading;
    }
    return null;
  }

  /// The page where the person logs in at the broker
  ///
  /// The broker then opens `/investments/brokers` of this server, with the same `state` and a `request_token` or `code`.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerLoginInput] brokerLoginInput (required):
  Future<Response> startBrokerLoginWithHttpInfo(
    String id,
    BrokerLoginInput brokerLoginInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/brokers/{id}/login'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = brokerLoginInput;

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

  /// The page where the person logs in at the broker
  ///
  /// The broker then opens `/investments/brokers` of this server, with the same `state` and a `request_token` or `code`.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [BrokerLoginInput] brokerLoginInput (required):
  Future<WebAddress?> startBrokerLogin(
    String id,
    BrokerLoginInput brokerLoginInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await startBrokerLoginWithHttpInfo(
      id,
      brokerLoginInput,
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
}
