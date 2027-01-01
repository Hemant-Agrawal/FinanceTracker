#!/usr/bin/env bash
# Builds the Android app that people download, and signs it with the key in ANDROID_KEY_FILE.
#   tool/build-apk.sh <where to put it> [kinds of processor]
set -euo pipefail
cd "$(dirname "$0")/.."

out="$1"
: "${ANDROID_KEY_FILE:?}" "${ANDROID_KEY_PASSWORD:?}"
# Android only installs a higher number over a lower one, so it is made from the version: 0.1.0 is 1000.
IFS=. read -r major minor patch < <(sed -n 's/^version: \([0-9.]*\).*/\1/p' pubspec.yaml)
number=$((major * 1000000 + minor * 1000 + patch))

flutter build apk --release --build-number "$number" --target-platform "${2:-android-arm,android-arm64}"
cp build/app/outputs/flutter-apk/app-release.apk "$out"

signer=$("$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)apksigner" verify --print-certs "$out")
echo "$signer"
if grep -q 'CN=Android Debug' <<< "$signer"; then
  echo "This is signed with the debug key."
  exit 1
fi
