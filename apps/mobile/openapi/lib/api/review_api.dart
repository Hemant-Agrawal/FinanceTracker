//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReviewApi {
  ReviewApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// All transactions that wait are right
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [SpaceQuery] spaceQuery (required):
  Future<Response> confirmAllWithHttpInfo(
    SpaceQuery spaceQuery, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/review/all';

    // ignore: prefer_final_locals
    Object? postBody = spaceQuery;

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

  /// All transactions that wait are right
  ///
  /// Parameters:
  ///
  /// * [SpaceQuery] spaceQuery (required):
  Future<Counted?> confirmAll(
    SpaceQuery spaceQuery, {
    Future<void>? abortTrigger,
  }) async {
    final response = await confirmAllWithHttpInfo(
      spaceQuery,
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
        'Counted',
      ) as Counted;
    }
    return null;
  }

  /// A transaction is right, with the category that was chosen
  ///
  /// `always` is the text from which a rule is made for the ones to come.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [ReviewInput] reviewInput (required):
  Future<Response> confirmReviewWithHttpInfo(
    String id,
    ReviewInput reviewInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/review/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = reviewInput;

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

  /// A transaction is right, with the category that was chosen
  ///
  /// `always` is the text from which a rule is made for the ones to come.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [ReviewInput] reviewInput (required):
  Future<void> confirmReview(
    String id,
    ReviewInput reviewInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await confirmReviewWithHttpInfo(
      id,
      reviewInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// How much came in by itself and waits for a look
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> countReviewWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/review/count';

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

  /// How much came in by itself and waits for a look
  Future<Counted?> countReview({
    Future<void>? abortTrigger,
  }) async {
    final response = await countReviewWithHttpInfo(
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
        'Counted',
      ) as Counted;
    }
    return null;
  }

  /// Leave one out
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> ignoreMessageWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/messages/{id}'.replaceAll('{id}', id);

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

  /// Leave one out
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> ignoreMessage(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await ignoreMessageWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Payments from bank messages and mail that are not added yet
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listWaitingMessagesWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/messages';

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

  /// Payments from bank messages and mail that are not added yet
  Future<List<WaitingMessage>?> listWaitingMessages({
    Future<void>? abortTrigger,
  }) async {
    final response = await listWaitingMessagesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<WaitingMessage>') as List)
          .cast<WaitingMessage>()
          .toList(growable: false);
    }
    return null;
  }

  /// Add one to an account, and the later ones of the same account or card
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PlaceInput] placeInput (required):
  Future<Response> placeMessageWithHttpInfo(
    String id,
    PlaceInput placeInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/messages/{id}/account'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = placeInput;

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

  /// Add one to an account, and the later ones of the same account or card
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [PlaceInput] placeInput (required):
  Future<Counted?> placeMessage(
    String id,
    PlaceInput placeInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await placeMessageWithHttpInfo(
      id,
      placeInput,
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
        'Counted',
      ) as Counted;
    }
    return null;
  }
}
