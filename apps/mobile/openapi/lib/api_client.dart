//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ApiClient {
  ApiClient({
    this.basePath = 'http://localhost',
    this.authentication,
  });

  final String basePath;
  final Authentication? authentication;

  var _client = Client();
  final _defaultHeaderMap = <String, String>{};

  /// Returns the current HTTP [Client] instance to use in this class.
  ///
  /// The return value is guaranteed to never be null.
  Client get client => _client;

  /// Requests to use a new HTTP [Client] in this class.
  set client(Client newClient) {
    _client = newClient;
  }

  Map<String, String> get defaultHeaderMap => _defaultHeaderMap;

  void addDefaultHeader(String key, String value) {
    _defaultHeaderMap[key] = value;
  }

  // We don't use a Map<String, String> for queryParams.
  // If collectionFormat is 'multi', a key might appear multiple times.
  Future<Response> invokeAPI(
    String path,
    String method,
    List<QueryParam> queryParams,
    Object? body,
    Map<String, String> headerParams,
    Map<String, String> formParams,
    String? contentType, {
    Future<void>? abortTrigger,
  }) async {
    await authentication?.applyToParams(queryParams, headerParams);

    headerParams.addAll(_defaultHeaderMap);
    if (contentType != null) {
      headerParams['Content-Type'] = contentType;
    }

    final urlEncodedQueryParams = queryParams.map((param) => '$param');
    final queryString = urlEncodedQueryParams.isNotEmpty ? '?${urlEncodedQueryParams.join('&')}' : '';
    final uri = Uri.parse('$basePath$path$queryString');

    try {
      // Special case for uploading a single file which isn't a 'multipart/form-data'.
      if (body is MultipartFile &&
          (contentType == null || !contentType.toLowerCase().startsWith('multipart/form-data'))) {
        final request = AbortableStreamedRequest(method, uri, abortTrigger: abortTrigger);
        request.headers.addAll(headerParams);
        request.contentLength = body.length;
        body.finalize().listen(
              request.sink.add,
              onDone: request.sink.close,
              // ignore: avoid_types_on_closure_parameters
              onError: (Object error, StackTrace trace) => request.sink.close(),
              cancelOnError: true,
            );
        final response = await _client.send(request);
        return Response.fromStream(response);
      }

      if (body is MultipartRequest) {
        final request = AbortableMultipartRequest(method, uri, abortTrigger: abortTrigger);
        request.fields.addAll(body.fields);
        request.files.addAll(body.files);
        request.headers.addAll(body.headers);
        request.headers.addAll(headerParams);
        final response = await _client.send(request);
        return Response.fromStream(response);
      }

      final msgBody = contentType == 'application/x-www-form-urlencoded' ? formParams : await serializeAsync(body);
      final nullableHeaderParams = headerParams.isEmpty ? null : headerParams;

      final request = AbortableRequest(method, uri, abortTrigger: abortTrigger);
      if (nullableHeaderParams != null) {
        request.headers.addAll(nullableHeaderParams);
      }
      if (msgBody is String && msgBody.isNotEmpty) {
        request.body = msgBody;
      } else if (msgBody is List<int> && msgBody.isNotEmpty) {
        request.bodyBytes = msgBody;
      } else if (msgBody is Map<String, String>) {
        request.bodyFields = msgBody;
      }
      final response = await _client.send(request);
      return Response.fromStream(response);
    } on SocketException catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.badRequest,
        'Socket operation failed: $method $path',
        error,
        trace,
      );
    } on TlsException catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.badRequest,
        'TLS/SSL communication failed: $method $path',
        error,
        trace,
      );
    } on IOException catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.badRequest,
        'I/O operation failed: $method $path',
        error,
        trace,
      );
    } on ClientException catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.badRequest,
        'HTTP connection failed: $method $path',
        error,
        trace,
      );
    } on Exception catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.badRequest,
        'Exception occurred: $method $path',
        error,
        trace,
      );
    }
  }

  Future<dynamic> deserializeAsync(
    String value,
    String targetType, {
    bool growable = false,
  }) async =>
      // ignore: deprecated_member_use_from_same_package
      deserialize(value, targetType, growable: growable);

  @Deprecated('Scheduled for removal in OpenAPI Generator 6.x. Use deserializeAsync() instead.')
  dynamic deserialize(
    String value,
    String targetType, {
    bool growable = false,
  }) {
    // Remove all spaces. Necessary for regular expressions as well.
    targetType = targetType.replaceAll(' ', ''); // ignore: parameter_assignments

    // If the expected target type is String, nothing to do...
    return targetType == 'String' ? value : fromJson(json.decode(value), targetType, growable: growable);
  }

  // ignore: deprecated_member_use_from_same_package
  Future<String> serializeAsync(Object? value) async => serialize(value);

  @Deprecated('Scheduled for removal in OpenAPI Generator 6.x. Use serializeAsync() instead.')
  String serialize(Object? value) => value == null ? '' : json.encode(value);

  /// Returns a native instance of an OpenAPI class matching the [specified type][targetType].
  static dynamic fromJson(
    dynamic value,
    String targetType, {
    bool growable = false,
  }) {
    try {
      switch (targetType) {
        case 'String':
          return value is String ? value : value.toString();
        case 'int':
          return value is int ? value : int.parse('$value');
        case 'double':
          return value is double ? value : double.parse('$value');
        case 'bool':
          if (value is bool) {
            return value;
          }
          final valueString = '$value'.toLowerCase();
          return valueString == 'true' || valueString == '1';
        case 'DateTime':
          return value is DateTime ? value : DateTime.tryParse(value);
        case 'Account':
          return Account.fromJson(value);
        case 'AccountHolds':
          return AccountHoldsTypeTransformer().decode(value);
        case 'AccountInput':
          return AccountInput.fromJson(value);
        case 'AccountKind':
          return AccountKindTypeTransformer().decode(value);
        case 'Added':
          return Added.fromJson(value);
        case 'AddedBy':
          return AddedByTypeTransformer().decode(value);
        case 'AiAccess':
          return AiAccessTypeTransformer().decode(value);
        case 'AiChange':
          return AiChange.fromJson(value);
        case 'AiConnection':
          return AiConnection.fromJson(value);
        case 'AiConnectionInput':
          return AiConnectionInput.fromJson(value);
        case 'AiReader':
          return AiReader.fromJson(value);
        case 'AiRequest':
          return AiRequest.fromJson(value);
        case 'AiRequestStatus':
          return AiRequestStatusTypeTransformer().decode(value);
        case 'AiValue':
          return AiValue.fromJson(value);
        case 'AnswerInput':
          return AnswerInput.fromJson(value);
        case 'ApiAccess':
          return ApiAccessTypeTransformer().decode(value);
        case 'ApiError':
          return ApiError.fromJson(value);
        case 'ApiKey':
          return ApiKey.fromJson(value);
        case 'ApiKeyInput':
          return ApiKeyInput.fromJson(value);
        case 'Asset':
          return Asset.fromJson(value);
        case 'AssetDetailsInput':
          return AssetDetailsInput.fromJson(value);
        case 'AssetInput':
          return AssetInput.fromJson(value);
        case 'AssetKind':
          return AssetKindTypeTransformer().decode(value);
        case 'AssetTarget':
          return AssetTarget.fromJson(value);
        case 'AssetValue':
          return AssetValue.fromJson(value);
        case 'AssetValueInput':
          return AssetValueInput.fromJson(value);
        case 'Attachment':
          return Attachment.fromJson(value);
        case 'BackupCodes':
          return BackupCodes.fromJson(value);
        case 'BankCheck':
          return BankCheck.fromJson(value);
        case 'BankFinding':
          return BankFinding.fromJson(value);
        case 'BankFindingKind':
          return BankFindingKindTypeTransformer().decode(value);
        case 'Bill':
          return Bill.fromJson(value);
        case 'BillInput':
          return BillInput.fromJson(value);
        case 'BillKind':
          return BillKindTypeTransformer().decode(value);
        case 'BillMatch':
          return BillMatch.fromJson(value);
        case 'Broker':
          return BrokerTypeTransformer().decode(value);
        case 'BrokerConnection':
          return BrokerConnection.fromJson(value);
        case 'BrokerCountInput':
          return BrokerCountInput.fromJson(value);
        case 'BrokerHolding':
          return BrokerHolding.fromJson(value);
        case 'BrokerHoldingInput':
          return BrokerHoldingInput.fromJson(value);
        case 'BrokerInput':
          return BrokerInput.fromJson(value);
        case 'BrokerLoginInput':
          return BrokerLoginInput.fromJson(value);
        case 'BrokerReadInput':
          return BrokerReadInput.fromJson(value);
        case 'BrokerReading':
          return BrokerReading.fromJson(value);
        case 'Budget':
          return Budget.fromJson(value);
        case 'BudgetInput':
          return BudgetInput.fromJson(value);
        case 'CalendarDay':
          return CalendarDay.fromJson(value);
        case 'CalendarMonth':
          return CalendarMonth.fromJson(value);
        case 'CardBefore':
          return CardBefore.fromJson(value);
        case 'CardBill':
          return CardBill.fromJson(value);
        case 'CardData':
          return CardData.fromJson(value);
        case 'CardGoal':
          return CardGoal.fromJson(value);
        case 'CardGoalInput':
          return CardGoalInput.fromJson(value);
        case 'CardGoalKind':
          return CardGoalKindTypeTransformer().decode(value);
        case 'CardGoalPeriod':
          return CardGoalPeriodTypeTransformer().decode(value);
        case 'CardGoalProgress':
          return CardGoalProgress.fromJson(value);
        case 'CardGroup':
          return CardGroupTypeTransformer().decode(value);
        case 'CardLook':
          return CardLookTypeTransformer().decode(value);
        case 'CardMeasure':
          return CardMeasureTypeTransformer().decode(value);
        case 'CardOverview':
          return CardOverview.fromJson(value);
        case 'CardQueryInput':
          return CardQueryInput.fromJson(value);
        case 'CardQuestionInput':
          return CardQuestionInput.fromJson(value);
        case 'CardSeries':
          return CardSeries.fromJson(value);
        case 'CardSource':
          return CardSourceTypeTransformer().decode(value);
        case 'CardSpent':
          return CardSpent.fromJson(value);
        case 'CardSplit':
          return CardSplitTypeTransformer().decode(value);
        case 'CardTerms':
          return CardTerms.fromJson(value);
        case 'CardTermsInput':
          return CardTermsInput.fromJson(value);
        case 'CardType':
          return CardTypeTypeTransformer().decode(value);
        case 'CardUnit':
          return CardUnitTypeTransformer().decode(value);
        case 'CardValue':
          return CardValue.fromJson(value);
        case 'CasImportInput':
          return CasImportInput.fromJson(value);
        case 'CasInput':
          return CasInput.fromJson(value);
        case 'CasPreview':
          return CasPreview.fromJson(value);
        case 'CasResult':
          return CasResult.fromJson(value);
        case 'CasScheme':
          return CasScheme.fromJson(value);
        case 'CashInput':
          return CashInput.fromJson(value);
        case 'Category':
          return Category.fromJson(value);
        case 'CategoryChangeInput':
          return CategoryChangeInput.fromJson(value);
        case 'CategoryInput':
          return CategoryInput.fromJson(value);
        case 'CategoryKind':
          return CategoryKindTypeTransformer().decode(value);
        case 'CategoryNames':
          return CategoryNames.fromJson(value);
        case 'Change':
          return Change.fromJson(value);
        case 'ChangedVia':
          return ChangedViaTypeTransformer().decode(value);
        case 'ChartRange':
          return ChartRangeTypeTransformer().decode(value);
        case 'CloseInput':
          return CloseInput.fromJson(value);
        case 'CloseStatementInput':
          return CloseStatementInput.fromJson(value);
        case 'CompanyInput':
          return CompanyInput.fromJson(value);
        case 'ConnectInput':
          return ConnectInput.fromJson(value);
        case 'ConnectionRequest':
          return ConnectionRequest.fromJson(value);
        case 'Contact':
          return Contact.fromJson(value);
        case 'ContactInviteInput':
          return ContactInviteInput.fromJson(value);
        case 'Counted':
          return Counted.fromJson(value);
        case 'CreatedAsset':
          return CreatedAsset.fromJson(value);
        case 'CreatedLink':
          return CreatedLink.fromJson(value);
        case 'CreatedTransaction':
          return CreatedTransaction.fromJson(value);
        case 'Currency':
          return Currency.fromJson(value);
        case 'CurrencyCode':
          return CurrencyCodeTypeTransformer().decode(value);
        case 'DailyRate':
          return DailyRate.fromJson(value);
        case 'Dashboard':
          return Dashboard.fromJson(value);
        case 'DashboardCard':
          return DashboardCard.fromJson(value);
        case 'DashboardCardInput':
          return DashboardCardInput.fromJson(value);
        case 'DashboardInput':
          return DashboardInput.fromJson(value);
        case 'DashboardName':
          return DashboardName.fromJson(value);
        case 'DashboardPeriod':
          return DashboardPeriodTypeTransformer().decode(value);
        case 'DashboardSpacing':
          return DashboardSpacingTypeTransformer().decode(value);
        case 'DashboardVersion':
          return DashboardVersion.fromJson(value);
        case 'DashboardWidth':
          return DashboardWidthTypeTransformer().decode(value);
        case 'DateOrder':
          return DateOrderTypeTransformer().decode(value);
        case 'DayBalance':
          return DayBalance.fromJson(value);
        case 'Debt':
          return Debt.fromJson(value);
        case 'DecisionInput':
          return DecisionInput.fromJson(value);
        case 'DematAccount':
          return DematAccount.fromJson(value);
        case 'DematFolios':
          return DematFolios.fromJson(value);
        case 'DematInput':
          return DematInput.fromJson(value);
        case 'DematItem':
          return DematItem.fromJson(value);
        case 'DematPreview':
          return DematPreview.fromJson(value);
        case 'DematResult':
          return DematResult.fromJson(value);
        case 'DematRowsInput':
          return DematRowsInput.fromJson(value);
        case 'DematStatement':
          return DematStatement.fromJson(value);
        case 'DematStatus':
          return DematStatusTypeTransformer().decode(value);
        case 'DueDateInput':
          return DueDateInput.fromJson(value);
        case 'DueItem':
          return DueItem.fromJson(value);
        case 'EndingsInput':
          return EndingsInput.fromJson(value);
        case 'EntryPart':
          return EntryPart.fromJson(value);
        case 'EntryPartInput':
          return EntryPartInput.fromJson(value);
        case 'EntryType':
          return EntryTypeTypeTransformer().decode(value);
        case 'EntryTypeFilter':
          return EntryTypeFilterTypeTransformer().decode(value);
        case 'ExpectedItem':
          return ExpectedItem.fromJson(value);
        case 'ExpectedKind':
          return ExpectedKindTypeTransformer().decode(value);
        case 'ExpiringPoints':
          return ExpiringPoints.fromJson(value);
        case 'FamilyInput':
          return FamilyInput.fromJson(value);
        case 'FilePassword':
          return FilePassword.fromJson(value);
        case 'FilePasswordInput':
          return FilePasswordInput.fromJson(value);
        case 'FindingInput':
          return FindingInput.fromJson(value);
        case 'FinishedInput':
          return FinishedInput.fromJson(value);
        case 'ForeignAmount':
          return ForeignAmount.fromJson(value);
        case 'ForeignBalance':
          return ForeignBalance.fromJson(value);
        case 'Frequency':
          return FrequencyTypeTransformer().decode(value);
        case 'Friend':
          return Friend.fromJson(value);
        case 'FriendEntry':
          return FriendEntry.fromJson(value);
        case 'FriendEntryPage':
          return FriendEntryPage.fromJson(value);
        case 'FriendGroup':
          return FriendGroup.fromJson(value);
        case 'Gmail':
          return Gmail.fromJson(value);
        case 'GmailAnswerInput':
          return GmailAnswerInput.fromJson(value);
        case 'GmailConnection':
          return GmailConnection.fromJson(value);
        case 'GmailInput':
          return GmailInput.fromJson(value);
        case 'GmailProblem':
          return GmailProblemTypeTransformer().decode(value);
        case 'Goal':
          return Goal.fromJson(value);
        case 'GoalAccount':
          return GoalAccount.fromJson(value);
        case 'GoalEntry':
          return GoalEntry.fromJson(value);
        case 'GoalEntryInput':
          return GoalEntryInput.fromJson(value);
        case 'GoalInput':
          return GoalInput.fromJson(value);
        case 'GoalShare':
          return GoalShare.fromJson(value);
        case 'GroupInput':
          return GroupInput.fromJson(value);
        case 'GroupKind':
          return GroupKindTypeTransformer().decode(value);
        case 'HandEntryInput':
          return HandEntryInput.fromJson(value);
        case 'HandInput':
          return HandInput.fromJson(value);
        case 'HandTarget':
          return HandTarget.fromJson(value);
        case 'Handover':
          return Handover.fromJson(value);
        case 'HandoverAnswerInput':
          return HandoverAnswerInput.fromJson(value);
        case 'HandoverBank':
          return HandoverBank.fromJson(value);
        case 'HandoverCard':
          return HandoverCard.fromJson(value);
        case 'HandoverContent':
          return HandoverContent.fromJson(value);
        case 'HandoverFields':
          return HandoverFields.fromJson(value);
        case 'HandoverFieldsInput':
          return HandoverFieldsInput.fromJson(value);
        case 'HandoverFrom':
          return HandoverFrom.fromJson(value);
        case 'HandoverItem':
          return HandoverItem.fromJson(value);
        case 'HandoverNoteInput':
          return HandoverNoteInput.fromJson(value);
        case 'HandoverPart':
          return HandoverPart.fromJson(value);
        case 'HandoverPayment':
          return HandoverPayment.fromJson(value);
        case 'HandoverPlanInput':
          return HandoverPlanInput.fromJson(value);
        case 'HandoverState':
          return HandoverStateTypeTransformer().decode(value);
        case 'HandoverTrustee':
          return HandoverTrustee.fromJson(value);
        case 'HandoverTrusteeInput':
          return HandoverTrusteeInput.fromJson(value);
        case 'HistoryItem':
          return HistoryItem.fromJson(value);
        case 'HistoryPage':
          return HistoryPage.fromJson(value);
        case 'Holding':
          return Holding.fromJson(value);
        case 'HoldingEntry':
          return HoldingEntry.fromJson(value);
        case 'HoldingEntryType':
          return HoldingEntryTypeTypeTransformer().decode(value);
        case 'HoldingKind':
          return HoldingKindTypeTransformer().decode(value);
        case 'HomeKey':
          return HomeKey.fromJson(value);
        case 'HomeProof':
          return HomeProof.fromJson(value);
        case 'ImportAction':
          return ImportActionTypeTransformer().decode(value);
        case 'ImportBatch':
          return ImportBatch.fromJson(value);
        case 'ImportCheck':
          return ImportCheck.fromJson(value);
        case 'ImportChoiceInput':
          return ImportChoiceInput.fromJson(value);
        case 'ImportCurrency':
          return ImportCurrency.fromJson(value);
        case 'ImportInput':
          return ImportInput.fromJson(value);
        case 'ImportPreview':
          return ImportPreview.fromJson(value);
        case 'ImportResult':
          return ImportResult.fromJson(value);
        case 'ImportRow':
          return ImportRow.fromJson(value);
        case 'ImportStatus':
          return ImportStatusTypeTransformer().decode(value);
        case 'ImportTarget':
          return ImportTarget.fromJson(value);
        case 'ImportTargetInput':
          return ImportTargetInput.fromJson(value);
        case 'InvestmentCategory':
          return InvestmentCategory.fromJson(value);
        case 'Invitation':
          return Invitation.fromJson(value);
        case 'InviteInput':
          return InviteInput.fromJson(value);
        case 'InviteTarget':
          return InviteTarget.fromJson(value);
        case 'LastPayment':
          return LastPayment.fromJson(value);
        case 'LaterPrepayment':
          return LaterPrepayment.fromJson(value);
        case 'LinkInfo':
          return LinkInfo.fromJson(value);
        case 'LinkKind':
          return LinkKindTypeTransformer().decode(value);
        case 'LoanItem':
          return LoanItem.fromJson(value);
        case 'LoanPayment':
          return LoanPayment.fromJson(value);
        case 'LoanPaymentInput':
          return LoanPaymentInput.fromJson(value);
        case 'LoanPaymentKind':
          return LoanPaymentKindTypeTransformer().decode(value);
        case 'LoanPlan':
          return LoanPlan.fromJson(value);
        case 'LoanStart':
          return LoanStart.fromJson(value);
        case 'LoanStep':
          return LoanStep.fromJson(value);
        case 'LoansPage':
          return LoansPage.fromJson(value);
        case 'LockInput':
          return LockInput.fromJson(value);
        case 'LoginSession':
          return LoginSession.fromJson(value);
        case 'MailedStatement':
          return MailedStatement.fromJson(value);
        case 'MailedStatus':
          return MailedStatusTypeTransformer().decode(value);
        case 'Me':
          return Me.fromJson(value);
        case 'Member':
          return Member.fromJson(value);
        case 'MessageDoubt':
          return MessageDoubtTypeTransformer().decode(value);
        case 'MessageKey':
          return MessageKey.fromJson(value);
        case 'MessageKeyInput':
          return MessageKeyInput.fromJson(value);
        case 'Milestone':
          return Milestone.fromJson(value);
        case 'MilestoneKind':
          return MilestoneKindTypeTransformer().decode(value);
        case 'MoneyDirection':
          return MoneyDirectionTypeTransformer().decode(value);
        case 'MoneyMatch':
          return MoneyMatch.fromJson(value);
        case 'MutedInput':
          return MutedInput.fromJson(value);
        case 'NameInput':
          return NameInput.fromJson(value);
        case 'NamedStatement':
          return NamedStatement.fromJson(value);
        case 'NetWorth':
          return NetWorth.fromJson(value);
        case 'NetWorthGroup':
          return NetWorthGroup.fromJson(value);
        case 'NetWorthItem':
          return NetWorthItem.fromJson(value);
        case 'NetWorthKey':
          return NetWorthKeyTypeTransformer().decode(value);
        case 'NetWorthPoint':
          return NetWorthPoint.fromJson(value);
        case 'NewAccountKind':
          return NewAccountKindTypeTransformer().decode(value);
        case 'NewAiConnection':
          return NewAiConnection.fromJson(value);
        case 'NewApiKey':
          return NewApiKey.fromJson(value);
        case 'NewGoalInput':
          return NewGoalInput.fromJson(value);
        case 'NewMemberInput':
          return NewMemberInput.fromJson(value);
        case 'NewMessageKey':
          return NewMessageKey.fromJson(value);
        case 'NewPlaceInput':
          return NewPlaceInput.fromJson(value);
        case 'NewSpaceInput':
          return NewSpaceInput.fromJson(value);
        case 'NewStatementAccountInput':
          return NewStatementAccountInput.fromJson(value);
        case 'NewTransactionInput':
          return NewTransactionInput.fromJson(value);
        case 'NewWalletAccountInput':
          return NewWalletAccountInput.fromJson(value);
        case 'NewWalletKind':
          return NewWalletKindTypeTransformer().decode(value);
        case 'Notification':
          return Notification.fromJson(value);
        case 'NotificationCategory':
          return NotificationCategoryTypeTransformer().decode(value);
        case 'NotificationPage':
          return NotificationPage.fromJson(value);
        case 'OpenedPassword':
          return OpenedPassword.fromJson(value);
        case 'OwnMoneyInput':
          return OwnMoneyInput.fromJson(value);
        case 'OwnMoneyState':
          return OwnMoneyStateTypeTransformer().decode(value);
        case 'OwnPassword':
          return OwnPassword.fromJson(value);
        case 'Passkey':
          return Passkey.fromJson(value);
        case 'PasskeyRemoval':
          return PasskeyRemoval.fromJson(value);
        case 'PasswordChange':
          return PasswordChange.fromJson(value);
        case 'PastHoldingImport':
          return PastHoldingImport.fromJson(value);
        case 'PaymentInput':
          return PaymentInput.fromJson(value);
        case 'PaymentStatus':
          return PaymentStatusTypeTransformer().decode(value);
        case 'PayoutInput':
          return PayoutInput.fromJson(value);
        case 'PersonPicture':
          return PersonPicture.fromJson(value);
        case 'PictureInput':
          return PictureInput.fromJson(value);
        case 'PlaceInput':
          return PlaceInput.fromJson(value);
        case 'PointsBalance':
          return PointsBalance.fromJson(value);
        case 'Portfolio':
          return Portfolio.fromJson(value);
        case 'PrepaymentAnswer':
          return PrepaymentAnswer.fromJson(value);
        case 'PrepaymentInput':
          return PrepaymentInput.fromJson(value);
        case 'PrepaymentKeep':
          return PrepaymentKeepTypeTransformer().decode(value);
        case 'PrepaymentResult':
          return PrepaymentResult.fromJson(value);
        case 'PreviewInput':
          return PreviewInput.fromJson(value);
        case 'PriceInput':
          return PriceInput.fromJson(value);
        case 'PricesInput':
          return PricesInput.fromJson(value);
        case 'ProfileInput':
          return ProfileInput.fromJson(value);
        case 'PurchaseCheck':
          return PurchaseCheck.fromJson(value);
        case 'PurchaseInput':
          return PurchaseInput.fromJson(value);
        case 'RateInput':
          return RateInput.fromJson(value);
        case 'ReadInput':
          return ReadInput.fromJson(value);
        case 'ReadPartInput':
          return ReadPartInput.fromJson(value);
        case 'ReadResult':
          return ReadResult.fromJson(value);
        case 'ReadRow':
          return ReadRow.fromJson(value);
        case 'Readers':
          return Readers.fromJson(value);
        case 'ReadingStatus':
          return ReadingStatusTypeTransformer().decode(value);
        case 'Reconciliation':
          return Reconciliation.fromJson(value);
        case 'RefundedExpense':
          return RefundedExpense.fromJson(value);
        case 'ReminderInput':
          return ReminderInput.fromJson(value);
        case 'ReminderSettings':
          return ReminderSettings.fromJson(value);
        case 'ReportBefore':
          return ReportBefore.fromJson(value);
        case 'ReportIncome':
          return ReportIncome.fromJson(value);
        case 'ReportMonth':
          return ReportMonth.fromJson(value);
        case 'ReportPayee':
          return ReportPayee.fromJson(value);
        case 'ReportPeriod':
          return ReportPeriodTypeTransformer().decode(value);
        case 'ReportSpending':
          return ReportSpending.fromJson(value);
        case 'ReviewInput':
          return ReviewInput.fromJson(value);
        case 'RewardCard':
          return RewardCard.fromJson(value);
        case 'RewardCycle':
          return RewardCycle.fromJson(value);
        case 'RewardEntry':
          return RewardEntry.fromJson(value);
        case 'RewardEntryInput':
          return RewardEntryInput.fromJson(value);
        case 'RewardEntryKind':
          return RewardEntryKindTypeTransformer().decode(value);
        case 'RewardKind':
          return RewardKindTypeTransformer().decode(value);
        case 'RewardOffer':
          return RewardOffer.fromJson(value);
        case 'RewardPart':
          return RewardPart.fromJson(value);
        case 'RewardPlan':
          return RewardPlan.fromJson(value);
        case 'RewardPlanInput':
          return RewardPlanInput.fromJson(value);
        case 'RewardRule':
          return RewardRule.fromJson(value);
        case 'RewardRuleInput':
          return RewardRuleInput.fromJson(value);
        case 'RoleInput':
          return RoleInput.fromJson(value);
        case 'Rule':
          return Rule.fromJson(value);
        case 'RuleInput':
          return RuleInput.fromJson(value);
        case 'SavedDashboardInput':
          return SavedDashboardInput.fromJson(value);
        case 'SavingsCheck':
          return SavingsCheck.fromJson(value);
        case 'SavingsPaid':
          return SavingsPaid.fromJson(value);
        case 'SavingsRateInput':
          return SavingsRateInput.fromJson(value);
        case 'ServerRole':
          return ServerRoleTypeTransformer().decode(value);
        case 'ServerStatus':
          return ServerStatus.fromJson(value);
        case 'SharedEntry':
          return SharedEntry.fromJson(value);
        case 'SharedEntryInput':
          return SharedEntryInput.fromJson(value);
        case 'SharedEntryKind':
          return SharedEntryKindTypeTransformer().decode(value);
        case 'SharedEntryPage':
          return SharedEntryPage.fromJson(value);
        case 'SharedEntryShare':
          return SharedEntryShare.fromJson(value);
        case 'SharedGroup':
          return SharedGroup.fromJson(value);
        case 'ShortAccount':
          return ShortAccount.fromJson(value);
        case 'SignIn':
          return SignIn.fromJson(value);
        case 'SignInAnswer':
          return SignInAnswer.fromJson(value);
        case 'SimilarEntry':
          return SimilarEntry.fromJson(value);
        case 'SimilarRecord':
          return SimilarRecord.fromJson(value);
        case 'SimilarTo':
          return SimilarTo.fromJson(value);
        case 'SortDirection':
          return SortDirectionTypeTransformer().decode(value);
        case 'SortKey':
          return SortKeyTypeTransformer().decode(value);
        case 'Space':
          return Space.fromJson(value);
        case 'SpaceKind':
          return SpaceKindTypeTransformer().decode(value);
        case 'SpaceQuery':
          return SpaceQuery.fromJson(value);
        case 'SpaceRole':
          return SpaceRoleTypeTransformer().decode(value);
        case 'SpareMoney':
          return SpareMoney.fromJson(value);
        case 'SpendingReport':
          return SpendingReport.fromJson(value);
        case 'SplitGroup':
          return SplitGroup.fromJson(value);
        case 'SplitGroupDetail':
          return SplitGroupDetail.fromJson(value);
        case 'SplitInput':
          return SplitInput.fromJson(value);
        case 'SplitPartInput':
          return SplitPartInput.fromJson(value);
        case 'SplitPerson':
          return SplitPerson.fromJson(value);
        case 'StatementAccount':
          return StatementAccount.fromJson(value);
        case 'StatementAccountKind':
          return StatementAccountKindTypeTransformer().decode(value);
        case 'StatementDoubt':
          return StatementDoubtTypeTransformer().decode(value);
        case 'StatementFile':
          return StatementFile.fromJson(value);
        case 'StatementMapping':
          return StatementMapping.fromJson(value);
        case 'StatementOfEntry':
          return StatementOfEntry.fromJson(value);
        case 'StatementReading':
          return StatementReading.fromJson(value);
        case 'StockExtraInput':
          return StockExtraInput.fromJson(value);
        case 'SuggestInput':
          return SuggestInput.fromJson(value);
        case 'SuggestedCategory':
          return SuggestedCategory.fromJson(value);
        case 'Tag':
          return Tag.fromJson(value);
        case 'TagInput':
          return TagInput.fromJson(value);
        case 'TaxEstimate':
          return TaxEstimate.fromJson(value);
        case 'TaxKind':
          return TaxKindTypeTransformer().decode(value);
        case 'TaxPart':
          return TaxPart.fromJson(value);
        case 'TaxWait':
          return TaxWait.fromJson(value);
        case 'TodaySummary':
          return TodaySummary.fromJson(value);
        case 'TokenInput':
          return TokenInput.fromJson(value);
        case 'TradeMapping':
          return TradeMapping.fromJson(value);
        case 'TradePreview':
          return TradePreview.fromJson(value);
        case 'TradedStock':
          return TradedStock.fromJson(value);
        case 'TradesImportInput':
          return TradesImportInput.fromJson(value);
        case 'TradesInput':
          return TradesInput.fromJson(value);
        case 'TradesResult':
          return TradesResult.fromJson(value);
        case 'Transaction':
          return Transaction.fromJson(value);
        case 'TransactionInput':
          return TransactionInput.fromJson(value);
        case 'TransactionLoanPayment':
          return TransactionLoanPayment.fromJson(value);
        case 'TransactionMark':
          return TransactionMarkTypeTransformer().decode(value);
        case 'TransactionPage':
          return TransactionPage.fromJson(value);
        case 'TransactionReward':
          return TransactionReward.fromJson(value);
        case 'TransactionSplit':
          return TransactionSplit.fromJson(value);
        case 'TransactionType':
          return TransactionTypeTypeTransformer().decode(value);
        case 'TrialInput':
          return TrialInput.fromJson(value);
        case 'TwoFactorCode':
          return TwoFactorCode.fromJson(value);
        case 'TwoFactorSetup':
          return TwoFactorSetup.fromJson(value);
        case 'UsualSpending':
          return UsualSpending.fromJson(value);
        case 'VaultAccess':
          return VaultAccess.fromJson(value);
        case 'VaultAction':
          return VaultActionTypeTransformer().decode(value);
        case 'VaultFields':
          return VaultFields.fromJson(value);
        case 'VaultFieldsInput':
          return VaultFieldsInput.fromJson(value);
        case 'VaultInput':
          return VaultInput.fromJson(value);
        case 'VaultItem':
          return VaultItem.fromJson(value);
        case 'VaultKind':
          return VaultKindTypeTransformer().decode(value);
        case 'VaultShare':
          return VaultShare.fromJson(value);
        case 'VaultShareInput':
          return VaultShareInput.fromJson(value);
        case 'VaultSharesInput':
          return VaultSharesInput.fromJson(value);
        case 'WaitingMessage':
          return WaitingMessage.fromJson(value);
        case 'WalletAccount':
          return WalletAccount.fromJson(value);
        case 'WalletAccountInput':
          return WalletAccountInput.fromJson(value);
        case 'WalletAdded':
          return WalletAdded.fromJson(value);
        case 'WalletCategory':
          return WalletCategory.fromJson(value);
        case 'WalletCategoryInput':
          return WalletCategoryInput.fromJson(value);
        case 'WalletCheck':
          return WalletCheck.fromJson(value);
        case 'WalletChoicesInput':
          return WalletChoicesInput.fromJson(value);
        case 'WalletFile':
          return WalletFile.fromJson(value);
        case 'WalletFileInput':
          return WalletFileInput.fromJson(value);
        case 'WalletInput':
          return WalletInput.fromJson(value);
        case 'WalletTargetInput':
          return WalletTargetInput.fromJson(value);
        case 'WebAddress':
          return WebAddress.fromJson(value);
        case 'WorthOf':
          return WorthOfTypeTransformer().decode(value);
        default:
          dynamic match;
          if (value is List && (match = _regList.firstMatch(targetType)?.group(1)) != null) {
            return value
                .map<dynamic>((dynamic v) => fromJson(
                      v,
                      match,
                      growable: growable,
                    ))
                .toList(growable: growable);
          }
          if (value is Set && (match = _regSet.firstMatch(targetType)?.group(1)) != null) {
            return value
                .map<dynamic>((dynamic v) => fromJson(
                      v,
                      match,
                      growable: growable,
                    ))
                .toSet();
          }
          if (value is Map && (match = _regMap.firstMatch(targetType)?.group(1)) != null) {
            return Map<String, dynamic>.fromIterables(
              value.keys.cast<String>(),
              value.values.map<dynamic>((dynamic v) => fromJson(
                    v,
                    match,
                    growable: growable,
                  )),
            );
          }
      }
    } on Exception catch (error, trace) {
      throw ApiException.withInner(
        HttpStatus.internalServerError,
        'Exception during deserialization.',
        error,
        trace,
      );
    }
    throw ApiException(
      HttpStatus.internalServerError,
      'Could not find a suitable class for deserialization',
    );
  }
}

/// Primarily intended for use in an isolate.
class DeserializationMessage {
  const DeserializationMessage({
    required this.json,
    required this.targetType,
    this.growable = false,
  });

  /// The JSON value to deserialize.
  final String json;

  /// Target type to deserialize to.
  final String targetType;

  /// Whether to make deserialized lists or maps growable.
  final bool growable;
}

/// Primarily intended for use in an isolate.
Future<dynamic> decodeAsync(DeserializationMessage message) async {
  // Remove all spaces. Necessary for regular expressions as well.
  final targetType = message.targetType.replaceAll(' ', '');

  // If the expected target type is String, nothing to do...
  return targetType == 'String' ? message.json : json.decode(message.json);
}

/// Primarily intended for use in an isolate.
Future<dynamic> deserializeAsync(DeserializationMessage message) async {
  // Remove all spaces. Necessary for regular expressions as well.
  final targetType = message.targetType.replaceAll(' ', '');

  // If the expected target type is String, nothing to do...
  return targetType == 'String'
      ? message.json
      : ApiClient.fromJson(
          json.decode(message.json),
          targetType,
          growable: message.growable,
        );
}

/// Primarily intended for use in an isolate.
Future<String> serializeAsync(Object? value) async => value == null ? '' : json.encode(value);
