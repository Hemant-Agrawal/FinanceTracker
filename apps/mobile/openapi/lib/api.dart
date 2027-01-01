//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

library openapi.api;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:collection/collection.dart';
import 'package:http/http.dart';
import 'package:intl/intl.dart';
import 'package:meta/meta.dart';

part 'api_client.dart';
part 'api_helper.dart';
part 'api_exception.dart';
part 'auth/authentication.dart';
part 'auth/api_key_auth.dart';
part 'auth/oauth.dart';
part 'auth/http_basic_auth.dart';
part 'auth/http_bearer_auth.dart';

part 'api/accounts_api.dart';
part 'api/login_api.dart';
part 'api/planning_api.dart';
part 'api/server_api.dart';
part 'api/spaces_api.dart';
part 'api/transactions_api.dart';
part 'api/vault_api.dart';
part 'api/wealth_api.dart';

part 'model/account.dart';
part 'model/account_holds.dart';
part 'model/account_input.dart';
part 'model/account_kind.dart';
part 'model/added.dart';
part 'model/added_by.dart';
part 'model/api_error.dart';
part 'model/asset.dart';
part 'model/asset_details_input.dart';
part 'model/asset_input.dart';
part 'model/asset_kind.dart';
part 'model/asset_target.dart';
part 'model/asset_value.dart';
part 'model/asset_value_input.dart';
part 'model/bill.dart';
part 'model/bill_input.dart';
part 'model/bill_kind.dart';
part 'model/bill_match.dart';
part 'model/budget.dart';
part 'model/budget_input.dart';
part 'model/calendar_day.dart';
part 'model/calendar_month.dart';
part 'model/card_type.dart';
part 'model/cash_input.dart';
part 'model/category.dart';
part 'model/category_kind.dart';
part 'model/category_names.dart';
part 'model/chart_range.dart';
part 'model/close_input.dart';
part 'model/contact.dart';
part 'model/created_asset.dart';
part 'model/created_transaction.dart';
part 'model/currency.dart';
part 'model/currency_code.dart';
part 'model/daily_rate.dart';
part 'model/day_balance.dart';
part 'model/due_date_input.dart';
part 'model/due_item.dart';
part 'model/endings_input.dart';
part 'model/entry_part.dart';
part 'model/entry_part_input.dart';
part 'model/entry_type.dart';
part 'model/entry_type_filter.dart';
part 'model/expected_item.dart';
part 'model/expected_kind.dart';
part 'model/finished_input.dart';
part 'model/foreign_amount.dart';
part 'model/foreign_balance.dart';
part 'model/frequency.dart';
part 'model/goal.dart';
part 'model/goal_account.dart';
part 'model/goal_entry.dart';
part 'model/goal_entry_input.dart';
part 'model/goal_input.dart';
part 'model/goal_share.dart';
part 'model/hand_entry_input.dart';
part 'model/hand_input.dart';
part 'model/hand_target.dart';
part 'model/holding.dart';
part 'model/holding_entry.dart';
part 'model/holding_entry_type.dart';
part 'model/holding_kind.dart';
part 'model/home_key.dart';
part 'model/home_proof.dart';
part 'model/last_payment.dart';
part 'model/later_prepayment.dart';
part 'model/loan_item.dart';
part 'model/loan_payment.dart';
part 'model/loan_payment_input.dart';
part 'model/loan_payment_kind.dart';
part 'model/loan_plan.dart';
part 'model/loan_start.dart';
part 'model/loan_step.dart';
part 'model/loans_page.dart';
part 'model/lock_input.dart';
part 'model/me.dart';
part 'model/member.dart';
part 'model/milestone.dart';
part 'model/milestone_kind.dart';
part 'model/net_worth.dart';
part 'model/net_worth_group.dart';
part 'model/net_worth_item.dart';
part 'model/net_worth_key.dart';
part 'model/net_worth_point.dart';
part 'model/new_account_kind.dart';
part 'model/new_goal_input.dart';
part 'model/new_transaction_input.dart';
part 'model/notification_category.dart';
part 'model/payment_input.dart';
part 'model/payment_status.dart';
part 'model/payout_input.dart';
part 'model/portfolio.dart';
part 'model/prepayment_answer.dart';
part 'model/prepayment_input.dart';
part 'model/prepayment_keep.dart';
part 'model/prepayment_result.dart';
part 'model/price_input.dart';
part 'model/prices_input.dart';
part 'model/purchase_check.dart';
part 'model/purchase_input.dart';
part 'model/rate_input.dart';
part 'model/reconciliation.dart';
part 'model/refunded_expense.dart';
part 'model/reminder_settings.dart';
part 'model/reward_kind.dart';
part 'model/server_role.dart';
part 'model/server_status.dart';
part 'model/short_account.dart';
part 'model/sign_in.dart';
part 'model/sign_in_answer.dart';
part 'model/sort_direction.dart';
part 'model/sort_key.dart';
part 'model/space.dart';
part 'model/space_kind.dart';
part 'model/space_role.dart';
part 'model/spare_money.dart';
part 'model/tag.dart';
part 'model/tax_estimate.dart';
part 'model/tax_kind.dart';
part 'model/tax_part.dart';
part 'model/tax_wait.dart';
part 'model/today_summary.dart';
part 'model/transaction.dart';
part 'model/transaction_input.dart';
part 'model/transaction_loan_payment.dart';
part 'model/transaction_mark.dart';
part 'model/transaction_page.dart';
part 'model/transaction_reward.dart';
part 'model/transaction_split.dart';
part 'model/transaction_type.dart';
part 'model/two_factor_code.dart';
part 'model/usual_spending.dart';
part 'model/vault_access.dart';
part 'model/vault_action.dart';
part 'model/vault_fields.dart';
part 'model/vault_fields_input.dart';
part 'model/vault_input.dart';
part 'model/vault_item.dart';
part 'model/vault_kind.dart';
part 'model/vault_share.dart';
part 'model/vault_share_input.dart';
part 'model/vault_shares_input.dart';
part 'model/worth_of.dart';

/// An [ApiClient] instance that uses the default values obtained from
/// the OpenAPI specification file.
var defaultApiClient = ApiClient();

const _delimiters = {'csv': ',', 'ssv': ' ', 'tsv': '\t', 'pipes': '|'};
const _dateEpochMarker = 'epoch';
const _deepEquality = DeepCollectionEquality();
final _dateFormatter = DateFormat('yyyy-MM-dd');
final _regList = RegExp(r'^List<(.*)>$');
final _regSet = RegExp(r'^Set<(.*)>$');
final _regMap = RegExp(r'^Map<String,(.*)>$');

bool _isEpochMarker(String? pattern) => pattern == _dateEpochMarker || pattern == '/$_dateEpochMarker/';
