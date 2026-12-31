# RicheButler for Android and iOS

What the app does and why is in [docs/PLAN.md](../../docs/PLAN.md) under **Mobile app**. How it looks follows [docs/DESIGN.md](../../docs/DESIGN.md).

## Start it

You need [Flutter](https://docs.flutter.dev/get-started/install) 3.50.4 or newer, with Xcode for iOS or Android Studio for Android.

Start a server with made-up data in the main folder. The logins are in `apps/server/dev/settings.ts`.

```bash
npm run dev
```

```bash
npm run dev:seed
```

Then start the app from this folder.

```bash
flutter run
```

Type `http://localhost:5180` as the address. An Android emulator only reaches it after `adb reverse tcp:5180 tcp:5180`. Another address of the same computer does not work with the development server, because it only takes changes from the one it was set up with.

## Folders

| Folder          | What is in it                                                              |
| --------------- | -------------------------------------------------------------------------- |
| `openapi`       | The client, generated. Never edit it                                       |
| `lib/api`       | Sends requests: the session cookie, `Origin`, time limits, and what failed |
| `lib/services`  | What the app asks the server for, and what it keeps on the device          |
| `lib/providers` | State, with Riverpod                                                       |
| `lib/pages`     | Screens                                                                    |
| `lib/widgets`   | Parts that several screens use                                             |
| `lib/l10n`      | Every text, in five languages. English is `app_en.arb`                     |
| `lib/utils`     | Amounts, days and wording                                                  |

Screens only use providers, providers only use services, and services only use the API. Amounts are whole numbers in the smallest unit, and days are `YYYY-MM-DD` in a type of their own.

## Check it

```bash
dart format lib test integration_test
```

```bash
flutter analyze
```

```bash
flutter test
```

This one goes through the app with the real server from above. It adds, changes and deletes transactions there, and turns two-factor codes of one login on and off. GitHub runs it on an Android emulator for each pull request that changes the app.

```bash
flutter test integration_test/real_server_test.dart
```

To get pictures of the screens, set `PICTURES` to a folder. With `THEME=dark` they are dark.

```bash
PICTURES=/tmp/pictures flutter test test/app_test.dart
```

## When the server's API changes

`npm run api:spec` in the main folder writes the description. Then make the client again, and commit both. It needs Java 11 or newer.

```bash
tool/generate-client.sh
```
