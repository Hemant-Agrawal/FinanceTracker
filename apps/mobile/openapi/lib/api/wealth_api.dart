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
}
