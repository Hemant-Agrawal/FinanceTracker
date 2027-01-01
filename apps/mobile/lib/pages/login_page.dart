import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/login_forms.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Passkey, ServerRole;

/// Where someone is logged in, and what protects their login.
class LoginPage extends ConsumerWidget {
  const LoginPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final me = ref.watch(signedInProvider).me;
    final passkeys = ref.watch(passkeysProvider);
    final isAdmin = me.role == ServerRole.admin;
    return SectionPage(
      title: texts.loginAndSecurity,
      onRefresh: () async {
        ref.invalidate(loginsProvider);
        await Future.wait([ref.refresh(passkeysProvider.future), ref.read(changesProvider).refreshPerson()]);
      },
      children: [
        Section(
          title: texts.yourLogin,
          children: [
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Row(
                spacing: 12,
                children: [
                  const OwnAvatar(size: 48),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(me.name, style: context.styles.titleSmall),
                        Text(me.email, style: context.styles.bodySmall),
                        Text(isAdmin ? texts.serverAdmin : texts.memberWord, style: context.styles.bodySmall),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const _Logins(),
            ListTile(
              title: Text(texts.changePassword, style: context.styles.titleSmall),
              trailing: Icon(LucideIcons.chevronRight, size: 18, color: context.colors.muted),
              onTap: () async {
                final messenger = ScaffoldMessenger.of(context);
                if (await openForm<bool>(context, const PasswordForm()) ?? false) {
                  messenger.showSnackBar(SnackBar(content: Text(texts.passwordChanged)));
                }
              },
            ),
          ],
        ),
        Section(
          title: texts.twoFactorCodes,
          children: [
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 12,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 12,
                    children: [
                      Icon(
                        me.twoFactor ? LucideIcons.shieldCheck : LucideIcons.shieldOff,
                        size: 20,
                        color: me.twoFactor ? context.colors.gain : context.colors.muted,
                      ),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(me.twoFactor ? texts.onWord : texts.offWord, style: context.styles.titleSmall),
                            Text(
                              me.twoFactor
                                  ? texts.twoFactorOnText
                                  : isAdmin
                                  ? texts.twoFactorAdminText
                                  : texts.twoFactorOffText,
                              style: context.styles.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: me.twoFactor
                        ? [
                            OutlinedButton(
                              onPressed: () => openForm<void>(context, const NewCodesForm()),
                              child: Text(texts.newBackupCodes),
                            ),
                            OutlinedButton(
                              onPressed: () => openForm<void>(context, const TwoFactorOffForm()),
                              child: Text(texts.turnOff),
                            ),
                          ]
                        : [
                            FilledButton(
                              onPressed: () => openForm<void>(context, const TwoFactorOnForm()),
                              child: Text(texts.turnOn),
                            ),
                          ],
                  ),
                ],
              ),
            ),
          ],
        ),
        Section(
          title: texts.passkeys,
          children: [
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Text(texts.passkeysInBrowser, style: context.styles.bodySmall),
            ),
            if (passkeys.hasError && !passkeys.hasValue)
              Problem(text: failureText(texts, passkeys.error!), onRetry: () => ref.invalidate(passkeysProvider)),
            for (final passkey in passkeys.value ?? const <Passkey>[])
              ListTile(
                title: Text(passkeyName(texts, passkey), style: context.styles.titleSmall),
                subtitle: Text(
                  texts.addedOn(momentText(passkey.createdAt, texts.localeName)),
                  style: context.styles.bodySmall,
                ),
                trailing: OutlinedButton(
                  onPressed: () => openForm<void>(context, RemovePasskeyForm(passkey)),
                  child: Text(texts.remove, semanticsLabel: texts.removeNamed(passkeyName(texts, passkey))),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _Logins extends ConsumerStatefulWidget {
  const _Logins();

  @override
  ConsumerState<_Logins> createState() => _LoginsState();
}

class _LoginsState extends ConsumerState<_Logins> with Sending {
  Future<void> _end() => send(() async {
    await ref.read(authServiceProvider).endOtherLogins();
    ref.invalidate(loginsProvider);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final logins = ref.watch(loginsProvider);
    final others = (logins.value ?? 1) - 1;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (!logins.hasValue)
            Text(logins.hasError ? failureText(texts, logins.error!) : texts.loading, style: context.styles.bodyMedium)
          else ...[
            Text(
              others > 0
                  ? texts.alsoLoggedIn('$others', others == 1 ? texts.deviceWord : texts.devicesWord)
                  : texts.onlyHere,
              style: context.styles.bodyMedium,
            ),
            if (others > 0)
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: OutlinedButton(onPressed: isBusy ? null : _end, child: Text(texts.logOutOthers)),
              ),
          ],
          FailureLine(failure),
        ],
      ),
    );
  }
}
