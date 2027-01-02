---
title: 'Stocks and ETFs'
description: 'Import trades from your broker’s file, and handle splits, bonuses and dividends.'
---

Only want to see what you hold? Connect [your broker](../../wealth/brokers/) instead.

## Import your trades

1. Download your equity **tradebook** or order history from your broker as CSV or Excel, from your first trade until today.
2. Open **Investments**, choose **Import**, then **Stocks and ETFs**.
3. Check the columns. They are recognised by name, and you can correct them, so files from most brokers work.
4. Check the shares, then import. The review lists what is **new**, what **changes** and what stays the same, each with the number you have now and after the import.

Trades you already had are not added again. The newest import can be undone.

## Sold more than you had?

Then something is missing before that sale, usually a split, a bonus, or shares you got outside this broker. You can add it right there.

For a split from ₹10 to ₹2 face value, 1 share became 5.

## By hand

For a stock that is not here yet, open **Investments**, choose **Add**, then **Stock or ETF**. For one that is, open it and choose **Add trade, split or dividend**. This also fits shares from an IPO. Use the same symbol as your broker, so later files match it.

## Prices

There are no automatic share prices yet. The app uses the price of your last trade until you choose **Update prices** and enter new ones. A [demat statement](../../wealth/demat/) or [your broker](../../wealth/brokers/) also brings prices along.

To try it out, use these made-up [sample trades](https://github.com/Hemant-Agrawal/RicheButler/blob/master/apps/server/dev/sample-trades.csv). One of the stocks needs a split: 1 share became 5 on 15 January 2026.
