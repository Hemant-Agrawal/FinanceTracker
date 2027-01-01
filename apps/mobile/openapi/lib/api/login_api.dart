//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class LoginApi {
  LoginApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Choose a new password
  ///
  /// The cookie in the answer replaces the one before.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PasswordChange] passwordChange (required):
  Future<Response> changePasswordWithHttpInfo(
    PasswordChange passwordChange, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/change-password';

    // ignore: prefer_final_locals
    Object? postBody = passwordChange;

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

  /// Choose a new password
  ///
  /// The cookie in the answer replaces the one before.
  ///
  /// Parameters:
  ///
  /// * [PasswordChange] passwordChange (required):
  Future<void> changePassword(
    PasswordChange passwordChange, {
    Future<void>? abortTrigger,
  }) async {
    final response = await changePasswordWithHttpInfo(
      passwordChange,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Log out every other device
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> endOtherLoginsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/revoke-other-sessions';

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

  /// Log out every other device
  Future<void> endOtherLogins({
    Future<void>? abortTrigger,
  }) async {
    final response = await endOtherLoginsWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Who is signed in, their spaces, and which parts of the app are on
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> getMeWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/me';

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

  /// Who is signed in, their spaces, and which parts of the app are on
  Future<Me?> getMe({
    Future<void>? abortTrigger,
  }) async {
    final response = await getMeWithHttpInfo(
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
        'Me',
      ) as Me;
    }
    return null;
  }

  /// The picture of a person, as JPG, PNG or WebP
  ///
  /// Of the person asking, or of someone they share a space or group with. Missing when there is none.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] userId (required):
  Future<Response> getPictureWithHttpInfo(
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/pictures/{userId}'.replaceAll('{userId}', userId);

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

  /// The picture of a person, as JPG, PNG or WebP
  ///
  /// Of the person asking, or of someone they share a space or group with. Missing when there is none.
  ///
  /// Parameters:
  ///
  /// * [String] userId (required):
  Future<MultipartFile?> getPicture(
    String userId, {
    Future<void>? abortTrigger,
  }) async {
    final response = await getPictureWithHttpInfo(
      userId,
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

  /// Where this person is logged in
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listLoginsWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/list-sessions';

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

  /// Where this person is logged in
  Future<List<LoginSession>?> listLogins({
    Future<void>? abortTrigger,
  }) async {
    final response = await listLoginsWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<LoginSession>') as List)
          .cast<LoginSession>()
          .toList(growable: false);
    }
    return null;
  }

  /// Passkeys that can log in
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listPasskeysWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/passkey/list-user-passkeys';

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

  /// Passkeys that can log in
  Future<List<Passkey>?> listPasskeys({
    Future<void>? abortTrigger,
  }) async {
    final response = await listPasskeysWithHttpInfo(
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
      return (await apiClient.deserializeAsync(responseBody, 'List<Passkey>') as List)
          .cast<Passkey>()
          .toList(growable: false);
    }
    return null;
  }

  /// Make new backup codes. The old ones stop working
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<Response> newBackupCodesWithHttpInfo(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/two-factor/generate-backup-codes';

    // ignore: prefer_final_locals
    Object? postBody = ownPassword;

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

  /// Make new backup codes. The old ones stop working
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<BackupCodes?> newBackupCodes(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    final response = await newBackupCodesWithHttpInfo(
      ownPassword,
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
        'BackupCodes',
      ) as BackupCodes;
    }
    return null;
  }

  /// Refuse a passkey from now on
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [PasskeyRemoval] passkeyRemoval (required):
  Future<Response> removePasskeyWithHttpInfo(
    PasskeyRemoval passkeyRemoval, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/passkey/delete-passkey';

    // ignore: prefer_final_locals
    Object? postBody = passkeyRemoval;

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

  /// Refuse a passkey from now on
  ///
  /// Parameters:
  ///
  /// * [PasskeyRemoval] passkeyRemoval (required):
  Future<void> removePasskey(
    PasskeyRemoval passkeyRemoval, {
    Future<void>? abortTrigger,
  }) async {
    final response = await removePasskeyWithHttpInfo(
      passkeyRemoval,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Sign in with email and password
  ///
  /// The cookie in the answer is the login, unless a code is needed too.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [SignIn] signIn (required):
  Future<Response> signInWithHttpInfo(
    SignIn signIn, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/sign-in/email';

    // ignore: prefer_final_locals
    Object? postBody = signIn;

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

  /// Sign in with email and password
  ///
  /// The cookie in the answer is the login, unless a code is needed too.
  ///
  /// Parameters:
  ///
  /// * [SignIn] signIn (required):
  Future<SignInAnswer?> signIn(
    SignIn signIn, {
    Future<void>? abortTrigger,
  }) async {
    final response = await signInWithHttpInfo(
      signIn,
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
        'SignInAnswer',
      ) as SignInAnswer;
    }
    return null;
  }

  /// End this login
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> signOutWithHttpInfo({
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/sign-out';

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

  /// End this login
  Future<void> signOut({
    Future<void>? abortTrigger,
  }) async {
    final response = await signOutWithHttpInfo(
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Make a key for an authenticator app
  ///
  /// Codes are asked for once a first one was sent to `verifyTwoFactorCode`.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<Response> startTwoFactorWithHttpInfo(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/two-factor/enable';

    // ignore: prefer_final_locals
    Object? postBody = ownPassword;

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

  /// Make a key for an authenticator app
  ///
  /// Codes are asked for once a first one was sent to `verifyTwoFactorCode`.
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<TwoFactorSetup?> startTwoFactor(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    final response = await startTwoFactorWithHttpInfo(
      ownPassword,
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
        'TwoFactorSetup',
      ) as TwoFactorSetup;
    }
    return null;
  }

  /// Ask for no code any more
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<Response> stopTwoFactorWithHttpInfo(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/two-factor/disable';

    // ignore: prefer_final_locals
    Object? postBody = ownPassword;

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

  /// Ask for no code any more
  ///
  /// Parameters:
  ///
  /// * [OwnPassword] ownPassword (required):
  Future<void> stopTwoFactor(
    OwnPassword ownPassword, {
    Future<void>? abortTrigger,
  }) async {
    final response = await stopTwoFactorWithHttpInfo(
      ownPassword,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Second step of signing in, with a backup code
  ///
  /// Needs the cookies of the first step. The new cookie in the answer is the login. Each code works once.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TwoFactorCode] twoFactorCode (required):
  Future<Response> verifyBackupCodeWithHttpInfo(
    TwoFactorCode twoFactorCode, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/two-factor/verify-backup-code';

    // ignore: prefer_final_locals
    Object? postBody = twoFactorCode;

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

  /// Second step of signing in, with a backup code
  ///
  /// Needs the cookies of the first step. The new cookie in the answer is the login. Each code works once.
  ///
  /// Parameters:
  ///
  /// * [TwoFactorCode] twoFactorCode (required):
  Future<void> verifyBackupCode(
    TwoFactorCode twoFactorCode, {
    Future<void>? abortTrigger,
  }) async {
    final response = await verifyBackupCodeWithHttpInfo(
      twoFactorCode,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Second step of signing in, with a code from an authenticator app
  ///
  /// Needs the cookies of the first step. The new cookie in the answer is the login.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [TwoFactorCode] twoFactorCode (required):
  Future<Response> verifyTwoFactorCodeWithHttpInfo(
    TwoFactorCode twoFactorCode, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/auth/two-factor/verify-totp';

    // ignore: prefer_final_locals
    Object? postBody = twoFactorCode;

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

  /// Second step of signing in, with a code from an authenticator app
  ///
  /// Needs the cookies of the first step. The new cookie in the answer is the login.
  ///
  /// Parameters:
  ///
  /// * [TwoFactorCode] twoFactorCode (required):
  Future<void> verifyTwoFactorCode(
    TwoFactorCode twoFactorCode, {
    Future<void>? abortTrigger,
  }) async {
    final response = await verifyTwoFactorCodeWithHttpInfo(
      twoFactorCode,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
