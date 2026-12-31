#!/usr/bin/env bash
# Creates the key that signs the Android app. Needed once, ever: phones only take updates signed with the same key.
# Nothing is sent anywhere, and the password is never shown.
set -euo pipefail

folder="${SIGNING_KEY_FOLDER:-$HOME/RicheButler-signing-key}"
if [ -e "$folder" ]; then
  echo "There is a key in $folder already. Nothing was changed."
  exit 1
fi
umask 077
mkdir -p "$folder"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Without a line break, which would become part of the password when it is pasted.
openssl rand -hex 32 | tr -d '\n' > "$folder/password.txt"
openssl req -x509 -newkey rsa:4096 -sha256 -nodes -days 18250 -subj "/CN=RicheButler" \
  -keyout "$work/key.pem" -out "$work/certificate.pem" 2> /dev/null
openssl pkcs12 -export -name richebutler -inkey "$work/key.pem" -in "$work/certificate.pem" \
  -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -passout "file:$folder/password.txt" -out "$folder/richebutler.p12"
base64 < "$folder/richebutler.p12" | tr -d '\n' > "$folder/richebutler.p12.txt"

cat <<TEXT
The key is in $folder:

  richebutler.p12      the key
  password.txt         its password
  richebutler.p12.txt  the key as text, for GitHub

Keep the first two in a password manager and in a backup. Without them, nobody can update the app on people's phones.
Never put them into the repository, an issue or a chat.
TEXT
