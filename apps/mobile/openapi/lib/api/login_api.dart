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
