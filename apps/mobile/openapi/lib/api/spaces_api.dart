//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SpacesApi {
  SpacesApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Join with an invite link
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TokenInput] tokenInput (required):
  Future<Response> acceptInviteWithHttpInfo(
    TokenInput tokenInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/links/accept';

    // ignore: prefer_final_locals
    Object? postBody = tokenInput;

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

  /// Join with an invite link
  ///
  /// Parameters:
  ///
  /// * [TokenInput] tokenInput (required):
  Future<void> acceptInvite(
    TokenInput tokenInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await acceptInviteWithHttpInfo(
      tokenInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Add a category to a space
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CategoryInput] categoryInput (required):
  Future<Response> addCategoryWithHttpInfo(
    String id,
    CategoryInput categoryInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/categories'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = categoryInput;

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

  /// Add a category to a space
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [CategoryInput] categoryInput (required):
  Future<Added?> addCategory(
    String id,
    CategoryInput categoryInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addCategoryWithHttpInfo(
      id,
      categoryInput,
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

  /// Make an invite link, or send it by email
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [InviteInput] inviteInput (required):
  Future<Response> addInviteWithHttpInfo(
    InviteInput inviteInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/invites';

    // ignore: prefer_final_locals
    Object? postBody = inviteInput;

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

  /// Make an invite link, or send it by email
  ///
  /// Parameters:
  ///
  /// * [InviteInput] inviteInput (required):
  Future<CreatedLink?> addInvite(
    InviteInput inviteInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addInviteWithHttpInfo(
      inviteInput,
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
        'CreatedLink',
      ) as CreatedLink;
    }
    return null;
  }

  /// Make a family space, and invite people to it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [NewSpaceInput] newSpaceInput (required):
  Future<Response> addSpaceWithHttpInfo(
    NewSpaceInput newSpaceInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces';

    // ignore: prefer_final_locals
    Object? postBody = newSpaceInput;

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

  /// Make a family space, and invite people to it
  ///
  /// Parameters:
  ///
  /// * [NewSpaceInput] newSpaceInput (required):
  Future<Space?> addSpace(
    NewSpaceInput newSpaceInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await addSpaceWithHttpInfo(
      newSpaceInput,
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
        'Space',
      ) as Space;
    }
    return null;
  }

  /// Connect with someone who asked, or not
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AnswerInput] answerInput (required):
  Future<Response> answerConnectionWithHttpInfo(
    String id,
    AnswerInput answerInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/connections/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = answerInput;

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

  /// Connect with someone who asked, or not
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AnswerInput] answerInput (required):
  Future<void> answerConnection(
    String id,
    AnswerInput answerInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await answerConnectionWithHttpInfo(
      id,
      answerInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Join what one was invited to, or not
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AnswerInput] answerInput (required):
  Future<Response> answerInvitationWithHttpInfo(
    String id,
    AnswerInput answerInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/invitations/{id}'.replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = answerInput;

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

  /// Join what one was invited to, or not
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AnswerInput] answerInput (required):
  Future<void> answerInvitation(
    String id,
    AnswerInput answerInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await answerInvitationWithHttpInfo(
      id,
      answerInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Ask someone to connect
  ///
  /// Answers the same whether or not the email has a login here.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ConnectInput] connectInput (required):
  Future<Response> askToConnectWithHttpInfo(
    ConnectInput connectInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/connections';

    // ignore: prefer_final_locals
    Object? postBody = connectInput;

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

  /// Ask someone to connect
  ///
  /// Answers the same whether or not the email has a login here.
  ///
  /// Parameters:
  ///
  /// * [ConnectInput] connectInput (required):
  Future<void> askToConnect(
    ConnectInput connectInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await askToConnectWithHttpInfo(
      connectInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Rename one, give it another picture, or hide it
  ///
  /// Only what is sent changes. A new name also shows on older transactions.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] categoryId (required):
  ///
  /// * [CategoryChangeInput] categoryChangeInput (required):
  Future<Response> changeCategoryWithHttpInfo(
    String id,
    String categoryId,
    CategoryChangeInput categoryChangeInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path =
        r'/api/spaces/{id}/categories/{categoryId}'.replaceAll('{id}', id).replaceAll('{categoryId}', categoryId);

    // ignore: prefer_final_locals
    Object? postBody = categoryChangeInput;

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

  /// Rename one, give it another picture, or hide it
  ///
  /// Only what is sent changes. A new name also shows on older transactions.
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] categoryId (required):
  ///
  /// * [CategoryChangeInput] categoryChangeInput (required):
  Future<void> changeCategory(
    String id,
    String categoryId,
    CategoryChangeInput categoryChangeInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await changeCategoryWithHttpInfo(
      id,
      categoryId,
      categoryChangeInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Change what someone may do in a family or group
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  ///
  /// * [RoleInput] roleInput (required):
  Future<Response> changeMemberRoleWithHttpInfo(
    String id,
    String userId,
    RoleInput roleInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/members/{userId}'.replaceAll('{id}', id).replaceAll('{userId}', userId);

    // ignore: prefer_final_locals
    Object? postBody = roleInput;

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

  /// Change what someone may do in a family or group
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  ///
  /// * [RoleInput] roleInput (required):
  Future<void> changeMemberRole(
    String id,
    String userId,
    RoleInput roleInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await changeMemberRoleWithHttpInfo(
      id,
      userId,
      roleInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// What an invite link is for, without using it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TokenInput] tokenInput (required):
  Future<Response> checkLinkWithHttpInfo(
    TokenInput tokenInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/links/check';

    // ignore: prefer_final_locals
    Object? postBody = tokenInput;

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

  /// What an invite link is for, without using it
  ///
  /// Parameters:
  ///
  /// * [TokenInput] tokenInput (required):
  Future<LinkInfo?> checkLink(
    TokenInput tokenInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await checkLinkWithHttpInfo(
      tokenInput,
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
        'LinkInfo',
      ) as LinkInfo;
    }
    return null;
  }

  /// End a connection
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] userId (required):
  Future<Response> disconnectWithHttpInfo(
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/contacts/{userId}'.replaceAll('{userId}', userId);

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

  /// End a connection
  ///
  /// Parameters:
  ///
  /// * [String] userId (required):
  Future<void> disconnect(
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await disconnectWithHttpInfo(
      userId,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Invite someone this person knows to a family or group
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ContactInviteInput] contactInviteInput (required):
  Future<Response> inviteContactWithHttpInfo(
    ContactInviteInput contactInviteInput, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/contacts/invite';

    // ignore: prefer_final_locals
    Object? postBody = contactInviteInput;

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

  /// Invite someone this person knows to a family or group
  ///
  /// Parameters:
  ///
  /// * [ContactInviteInput] contactInviteInput (required):
  Future<void> inviteContact(
    ContactInviteInput contactInviteInput, {
    Future<void>? abortTrigger,
  }) async {
    final response = await inviteContactWithHttpInfo(
      contactInviteInput,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Categories of a space with their pictures, also hidden ones
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listCategoriesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/categories/all'.replaceAll('{id}', id);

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

  /// Categories of a space with their pictures, also hidden ones
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<Category>?> listCategories(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listCategoriesWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Category>') as List)
          .cast<Category>()
          .toList(growable: false);
    }
    return null;
  }

  /// Names of the categories that are offered for a new transaction
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listCategoryNamesWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/categories'.replaceAll('{id}', id);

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

  /// Names of the categories that are offered for a new transaction
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<CategoryNames?> listCategoryNames(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listCategoryNamesWithHttpInfo(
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
        'CategoryNames',
      ) as CategoryNames;
    }
    return null;
  }

  /// Who wants to connect, and whom this person asked
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listConnectionRequestsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/connections';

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

  /// Who wants to connect, and whom this person asked
  Future<List<ConnectionRequest>?> listConnectionRequests({
    Future<void>? abortTrigger,
  }) async {
    final response = await listConnectionRequestsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<ConnectionRequest>') as List)
          .cast<ConnectionRequest>()
          .toList(growable: false);
    }
    return null;
  }

  /// Everyone this person knows here
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listContactsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/contacts';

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

  /// Everyone this person knows here
  Future<List<Contact>?> listContacts({
    Future<void>? abortTrigger,
  }) async {
    final response = await listContactsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Contact>') as List)
          .cast<Contact>()
          .toList(growable: false);
    }
    return null;
  }

  /// Spaces and groups this person is invited to
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listInvitationsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/invitations';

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

  /// Spaces and groups this person is invited to
  Future<List<Invitation>?> listInvitations({
    Future<void>? abortTrigger,
  }) async {
    final response = await listInvitationsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Invitation>') as List)
          .cast<Invitation>()
          .toList(growable: false);
    }
    return null;
  }

  /// Who is in a space
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> listMembersWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/members'.replaceAll('{id}', id);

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

  /// Who is in a space
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<List<Member>?> listMembers(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await listMembersWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Member>') as List)
          .cast<Member>()
          .toList(growable: false);
    }
    return null;
  }

  /// Delete one that was never used
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] categoryId (required):
  Future<Response> removeCategoryWithHttpInfo(
    String id,
    String categoryId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path =
        r'/api/spaces/{id}/categories/{categoryId}'.replaceAll('{id}', id).replaceAll('{categoryId}', categoryId);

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

  /// Delete one that was never used
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] categoryId (required):
  Future<void> removeCategory(
    String id,
    String categoryId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeCategoryWithHttpInfo(
      id,
      categoryId,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Remove someone from a family or group, or leave it
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<Response> removeMemberWithHttpInfo(
    String id,
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/spaces/{id}/members/{userId}'.replaceAll('{id}', id).replaceAll('{userId}', userId);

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

  /// Remove someone from a family or group, or leave it
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<void> removeMember(
    String id,
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removeMemberWithHttpInfo(
      id,
      userId,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Take back an own request to connect
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> takeBackConnectionWithHttpInfo(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/connections/{id}'.replaceAll('{id}', id);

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

  /// Take back an own request to connect
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> takeBackConnection(
    String id, {
    Future<void>? abortTrigger,
  }) async {
    final response = await takeBackConnectionWithHttpInfo(
      id,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
