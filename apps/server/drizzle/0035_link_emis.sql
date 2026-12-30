-- EMIs that were paid through a bill belong to the loan with that EMI, where only one loan of the space has it.
INSERT INTO "loan_payment" ("transaction_id", "account_id", "kind")
SELECT DISTINCT ON (t."id") t."id", loan."account_id", 'emi'
FROM "bill_event" e
JOIN "bill" b ON b."id" = e."bill_id" AND b."kind" = 'emi'
JOIN "ledger_transaction" t ON t."id" = e."transaction_id" AND t."type" = 'expense'
JOIN (
	SELECT min(a."account_id"::text)::uuid AS "account_id", l."space_id", a."monthly"
	FROM "asset" a
	JOIN "ledger_account" l ON l."id" = a."account_id" AND l."kind" = 'loan'
	WHERE a."monthly" IS NOT NULL
	GROUP BY l."space_id", a."monthly"
	HAVING count(*) = 1
) loan ON loan."space_id" = b."space_id" AND loan."monthly" = b."amount"
ON CONFLICT DO NOTHING;
