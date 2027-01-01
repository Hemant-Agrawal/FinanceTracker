//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class RewardsApi {
  RewardsApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Say what the bank gave, or that points were used
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RewardEntryInput] rewardEntryInput (required):
  Future<Response> addRewardEntryWithHttpInfo(
    String id,
    RewardEntryInput rewardEntryInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}/entries'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = rewardEntryInput;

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

  /// Say what the bank gave, or that points were used
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RewardEntryInput] rewardEntryInput (required):
  Future<Added?> addRewardEntry(
    String id,
    RewardEntryInput rewardEntryInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addRewardEntryWithHttpInfo(
      id,
      rewardEntryInput,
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

  /// The bills of a card, what was spent, and how far its goals are
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<Response> getCardOverviewWithHttpInfo(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}/overview'.replaceAll('{id}', id);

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

  /// The bills of a card, what was spent, and how far its goals are
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<CardOverview?> getCardOverview(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    final response = await getCardOverviewWithHttpInfo(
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
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'CardOverview',
      ) as CardOverview;
    }
    return null;
  }

  /// Which card gives most for a payment, the best first
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [int] amount (required):
  ///   In whole paise.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] category:
  ///   Only these categories, by their exact names.
  ///
  /// * [String] text:
  Future<Response> listBestCardsWithHttpInfo(
    String today,
    int amount, {
    String? space,
    String? category,
    String? text,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/best';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    queryParams.addAll(_queryParams('', 'today', today));
    if (category != null) {
      queryParams.addAll(_queryParams('', 'category', category));
    }
    if (text != null) {
      queryParams.addAll(_queryParams('', 'text', text));
    }
    queryParams.addAll(_queryParams('', 'amount', amount));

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

  /// Which card gives most for a payment, the best first
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [int] amount (required):
  ///   In whole paise.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] category:
  ///   Only these categories, by their exact names.
  ///
  /// * [String] text:
  Future<List<RewardOffer>?> listBestCards(
    String today,
    int amount, {
    String? space,
    String? category,
    String? text,
    Future<void>? abortTrigger,
  }) async {
    final response = await listBestCardsWithHttpInfo(
      today,
      amount,
      space: space,
      category: category,
      text: text,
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
      return (await apiClient.deserializeAsync(responseBody, 'List<RewardOffer>') as List)
          .cast<RewardOffer>()
          .toList(growable: false);
    }
    return null;
  }

  /// What each statement of a card gave
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<Response> listRewardCyclesWithHttpInfo(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}/cycles'.replaceAll('{id}', id);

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

  /// What each statement of a card gave
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<List<RewardCycle>?> listRewardCycles(
    String id,
    String today, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listRewardCyclesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<RewardCycle>') as List)
          .cast<RewardCycle>()
          .toList(growable: false);
    }
    return null;
  }

  /// What the bank gave and what was used, as people entered it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listRewardEntriesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}/entries'.replaceAll('{id}', id);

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

  /// What the bank gave and what was used, as people entered it
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<RewardEntry>?> listRewardEntries(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listRewardEntriesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<RewardEntry>') as List)
          .cast<RewardEntry>()
          .toList(growable: false);
    }
    return null;
  }

  /// Every credit card, and what it gives back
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
  Future<Response> listRewardsWithHttpInfo(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards';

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

  /// Every credit card, and what it gives back
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  Future<List<RewardCard>?> listRewards(
    String today, {
    String? space,
    Future<void>? abortTrigger,
  }) async {
    final response = await listRewardsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<RewardCard>') as List)
          .cast<RewardCard>()
          .toList(growable: false);
    }
    return null;
  }

  /// Remove what was entered
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeRewardEntryWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/entries/{id}'.replaceAll('{id}', id);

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

  /// Remove what was entered
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeRewardEntry(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeRewardEntryWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove the rates of a card, and what was entered for it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> removeRewardPlanWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}'.replaceAll('{id}', id);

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

  /// Remove the rates of a card, and what was entered for it
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> removeRewardPlan(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeRewardPlanWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Save the bill day, the yearly fee and the goals of a card
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CardTermsInput] cardTermsInput (required):
  Future<Response> saveCardTermsWithHttpInfo(
    String id,
    CardTermsInput cardTermsInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}/terms'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = cardTermsInput;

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

  /// Save the bill day, the yearly fee and the goals of a card
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CardTermsInput] cardTermsInput (required):
  Future<void> saveCardTerms(
    String id,
    CardTermsInput cardTermsInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await saveCardTermsWithHttpInfo(
      id,
      cardTermsInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Save the rates of a card
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RewardPlanInput] rewardPlanInput (required):
  Future<Response> saveRewardPlanWithHttpInfo(
    String id,
    RewardPlanInput rewardPlanInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/rewards/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = rewardPlanInput;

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

  /// Save the rates of a card
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [RewardPlanInput] rewardPlanInput (required):
  Future<void> saveRewardPlan(
    String id,
    RewardPlanInput rewardPlanInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await saveRewardPlanWithHttpInfo(
      id,
      rewardPlanInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
