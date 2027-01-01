//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PersonApi {
  PersonApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// How many notifications are unread
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> countUnreadWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/notifications/unread';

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

  /// How many notifications are unread
  Future<Counted?> countUnread({
    Future<void>? abortTrigger,
  }) async {
    final response = await countUnreadWithHttpInfo(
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

  /// Everything but cards and bank details, as one file
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<Response> exportEverythingWithHttpInfo(
    String today, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/export/everything.json';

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

  /// Everything but cards and bank details, as one file
  ///
  /// Parameters:
  ///
  /// * [String] today (required):
  ///   The day it is where the person is, as YYYY-MM-DD.
  Future<MultipartFile?> exportEverything(
    String today, {
    Future<void>? abortTrigger,
  }) async {
    final response = await exportEverythingWithHttpInfo(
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
        'MultipartFile',
      ) as MultipartFile;
    }
    return null;
  }

  /// All transactions as a table
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> exportTransactionsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/export/transactions.csv';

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

  /// All transactions as a table
  Future<MultipartFile?> exportTransactions({
    Future<void>? abortTrigger,
  }) async {
    final response = await exportTransactionsWithHttpInfo(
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

  /// Who changed what, the newest first
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  ///
  /// * [int] before:
  ///
  /// * [String] search:
  ///
  /// * [List<String>] searchActions:
  ///
  /// * [List<String>] area:
  ///
  /// * [ChangedVia] via:
  ///
  /// * [String] from:
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] until:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] subject:
  ///
  /// * [bool] entries:
  Future<Response> listChangesWithHttpInfo({
    int? page,
    int? pageSize,
    int? before,
    String? search,
    List<String>? searchActions,
    List<String>? area,
    ChangedVia? via,
    String? from,
    String? until,
    String? space,
    String? subject,
    bool? entries,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/history';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (page != null) {
      queryParams.addAll(_queryParams('', 'page', page));
    }
    if (pageSize != null) {
      queryParams.addAll(_queryParams('', 'pageSize', pageSize));
    }
    if (before != null) {
      queryParams.addAll(_queryParams('', 'before', before));
    }
    if (search != null) {
      queryParams.addAll(_queryParams('', 'search', search));
    }
    if (searchActions != null) {
      queryParams.addAll(_queryParams('multi', 'searchActions', searchActions));
    }
    if (area != null) {
      queryParams.addAll(_queryParams('multi', 'area', area));
    }
    if (via != null) {
      queryParams.addAll(_queryParams('', 'via', via));
    }
    if (from != null) {
      queryParams.addAll(_queryParams('', 'from', from));
    }
    if (until != null) {
      queryParams.addAll(_queryParams('', 'until', until));
    }
    if (space != null) {
      queryParams.addAll(_queryParams('', 'space', space));
    }
    if (subject != null) {
      queryParams.addAll(_queryParams('', 'subject', subject));
    }
    if (entries != null) {
      queryParams.addAll(_queryParams('', 'entries', entries));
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

  /// Who changed what, the newest first
  ///
  /// Parameters:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  ///
  /// * [int] before:
  ///
  /// * [String] search:
  ///
  /// * [List<String>] searchActions:
  ///
  /// * [List<String>] area:
  ///
  /// * [ChangedVia] via:
  ///
  /// * [String] from:
  ///   First day to include, as YYYY-MM-DD.
  ///
  /// * [String] until:
  ///
  /// * [String] space:
  ///   `all`, or the id of a space.
  ///
  /// * [String] subject:
  ///
  /// * [bool] entries:
  Future<HistoryPage?> listChanges({
    int? page,
    int? pageSize,
    int? before,
    String? search,
    List<String>? searchActions,
    List<String>? area,
    ChangedVia? via,
    String? from,
    String? until,
    String? space,
    String? subject,
    bool? entries,
    Future<void>? abortTrigger,
  }) async {
    final response = await listChangesWithHttpInfo(
      page: page,
      pageSize: pageSize,
      before: before,
      search: search,
      searchActions: searchActions,
      area: area,
      via: via,
      from: from,
      until: until,
      space: space,
      subject: subject,
      entries: entries,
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
        'HistoryPage',
      ) as HistoryPage;
    }
    return null;
  }

  /// What happened, the newest first
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [bool] unread:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  Future<Response> listNotificationsWithHttpInfo({
    bool? unread,
    int? page,
    int? pageSize,
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/notifications';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    if (unread != null) {
      queryParams.addAll(_queryParams('', 'unread', unread));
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

  /// What happened, the newest first
  ///
  /// Parameters:
  ///
  /// * [bool] unread:
  ///
  /// * [int] page:
  ///   Counted from 1.
  ///
  /// * [int] pageSize:
  Future<NotificationPage?> listNotifications({
    bool? unread,
    int? page,
    int? pageSize,
    Future<void>? abortTrigger,
  }) async {
    final response = await listNotificationsWithHttpInfo(
      unread: unread,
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
        'NotificationPage',
      ) as NotificationPage;
    }
    return null;
  }

  /// People with a picture, of those this person may see
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listPicturesWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/pictures';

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

  /// People with a picture, of those this person may see
  Future<List<PersonPicture>?> listPictures({
    Future<void>? abortTrigger,
  }) async {
    final response = await listPicturesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<PersonPicture>') as List)
          .cast<PersonPicture>()
          .toList(growable: false);
    }
    return null;
  }

  /// Mark one as read or unread
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [ReadInput] readInput (required):
  Future<Response> markNotificationWithHttpInfo(
    String id,
    ReadInput readInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/notifications/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = readInput;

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

  /// Mark one as read or unread
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [ReadInput] readInput (required):
  Future<void> markNotification(
    String id,
    ReadInput readInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await markNotificationWithHttpInfo(
      id,
      readInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Choose the kinds that are not sent
  ///
  /// Messages about the login always come.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [MutedInput] mutedInput (required):
  Future<Response> muteNotificationsWithHttpInfo(
    MutedInput mutedInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/notifications/muted';

    // ignore: prefer_final_locals
    Object? postBody = mutedInput;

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

  /// Choose the kinds that are not sent
  ///
  /// Messages about the login always come.
  ///
  /// Parameters:
  ///
  /// * [MutedInput] mutedInput (required):
  Future<void> muteNotifications(
    MutedInput mutedInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await muteNotificationsWithHttpInfo(
      mutedInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Mark everything as read
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> readAllNotificationsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/notifications/read-all';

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

  /// Mark everything as read
  Future<void> readAllNotifications({
    Future<void>? abortTrigger,
  }) async {
    final response = await readAllNotificationsWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Show the first letters of the name again
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> removePictureWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/me/picture';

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

  /// Show the first letters of the name again
  Future<void> removePicture({
    Future<void>? abortTrigger,
  }) async {
    final response = await removePictureWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Change the name, country and currency
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ProfileInput] profileInput (required):
  Future<Response> saveProfileWithHttpInfo(
    ProfileInput profileInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/me/profile';

    // ignore: prefer_final_locals
    Object? postBody = profileInput;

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

  /// Change the name, country and currency
  ///
  /// Parameters:
  ///
  /// * [ProfileInput] profileInput (required):
  Future<void> saveProfile(
    ProfileInput profileInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await saveProfileWithHttpInfo(
      profileInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Show a picture next to the name
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [MultipartFile] body (required):
  Future<Response> setPictureWithHttpInfo(
    MultipartFile body, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/me/picture';

    // ignore: prefer_final_locals
    Object? postBody = body;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/octet-stream'];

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

  /// Show a picture next to the name
  ///
  /// Parameters:
  ///
  /// * [MultipartFile] body (required):
  Future<void> setPicture(
    MultipartFile body, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setPictureWithHttpInfo(
      body,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// When the daily summary comes, and whether also by email
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ReminderInput] reminderInput (required):
  Future<Response> setRemindersWithHttpInfo(
    ReminderInput reminderInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/me/reminders';

    // ignore: prefer_final_locals
    Object? postBody = reminderInput;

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

  /// When the daily summary comes, and whether also by email
  ///
  /// Parameters:
  ///
  /// * [ReminderInput] reminderInput (required):
  Future<void> setReminders(
    ReminderInput reminderInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await setRemindersWithHttpInfo(
      reminderInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
