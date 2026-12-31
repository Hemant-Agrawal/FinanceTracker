---
title: 'Bank mail from Gmail'
description: 'Connect your Gmail, so payments and investment statements are read from it by themselves.'
---

Your bank sends an email for each payment. Your server can look for them in your Gmail every 15 minutes and write the payments down. It also finds the CAS that CAMS, KFintech, NSDL or CDSL send you.

From January 2027, banks may stop sending text messages for payments of up to ₹500. They still have to send an email, if they know your address. So turn on email alerts at your bank first.

## Make a Google client

Google only lets programs read Gmail that it knows. So you make a client of your own. It is free, takes about ten minutes, and means that no company stands between you and Google. Each person who connects a Gmail does this with their own Google account.

1. Open the [Google Cloud console](https://console.cloud.google.com/) with the Google account whose mail should be read, and create a project.
2. Search for **Gmail API** and choose **Enable**.
3. Open **Google Auth Platform**. When it asks who the app is for, choose **Personal** if it is offered. Only your own account can use it then, and Google does not have to check anything.
4. If only **Internal** and **External** are offered, choose **External**, and then **Publish app** under **Audience**. Without publishing, Google ends the access after 7 days. Google then warns that it has not verified the app. That is your own client, so you can go on.
5. Under **Clients**, create one of the type **Desktop app**. Copy the **client ID** and the **client secret**.

Google changes these pages now and then. The names may differ a little.

## Connect it

1. In the app, open **Settings**, then **Bank mail**. Paste the client ID and the client secret, and choose **Continue**.
2. Choose **Open Google**, choose your account, and allow reading your mail.
3. Your browser then says that a page cannot be reached. That is expected. Copy the whole address of that page.
4. Go back to the app, paste it, and choose **Connect**.

Payments are read from that moment on. Older ones are part of your balances already.

## What is added, and what waits

The first time, the app asks under **To check** which account the last digits belong to. After that:

| What came                                                           | What happens                        |
| ------------------------------------------------------------------- | ----------------------------------- |
| An ordinary payment                                                 | Added, and you confirm the category |
| One that a text message, a statement or you yourself brought before | Counted once                        |
| Mail whose sender Google could not confirm                          | Waits for you                       |
| A second mail with the same amount, account and day                 | Waits for you                       |
| ₹10,000 or more, and over three times your largest in six months    | Waits for you                       |

What waits is not counted until you choose **Add it**. With **Leave out** it never is. Look in the app of your bank when you are not sure, because anyone can send a mail that looks like one from a bank.

## Investment statements

A CAS that is found shows under **To check**. Choose **Open it**, enter its password, and import it as usual.

Tick **Remember the password**, and the next ones are read by themselves while the app is open. One that only carries on what you have is imported, and you get a notification. It waits for you when something is new or missing in it, or when its numbers do not fit.

- The password is saved encrypted on your server, and only you see it. Change or delete it under [Statements](../kept-statements/#passwords-of-files).
- The original of a statement that is imported is [kept for you](../kept-statements/).

## Good to know

- **Only reading.** The permission does not allow sending, changing or deleting mail. It does cover the whole mailbox, because Google offers nothing smaller. The app only asks for mail of banks and registrars.
- **No mail is kept,** only the payment, a fingerprint, and the investment statements you import. The access is stored encrypted.
- **Take it back** any time with **Disconnect**, or in your [Google account](https://myaccount.google.com/connections).
- **"Google ended the access"** can come after you changed your Google password. Connect again.

:::caution
The wording of HDFC, ICICI and Scapia Federal was checked against real mails. Other banks were tested with made-up ones only, and connecting was not yet tried with a real mailbox. If a mail is not recognised, [open an issue](https://github.com/Hemant-Agrawal/RicheButler/issues) with everything personal replaced.
:::
