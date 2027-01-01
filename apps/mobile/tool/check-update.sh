#!/usr/bin/env bash
# Whether a phone with the first app would install the second one over it: the same key, and a higher number.
#   tool/check-update.sh <older apk> <newer apk>
set -euo pipefail

tools=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)
key() { "${tools}apksigner" verify --print-certs "$1" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1; }
number() { "${tools}aapt2" dump badging "$1" | sed -n "s/^package:.* versionCode='\([0-9]*\)'.*/\1/p"; }

old_key=$(key "$1")
new_key=$(key "$2")
if [ -z "$old_key" ] || [ "$old_key" != "$new_key" ]; then
  echo "Signed with another key: $old_key before, $new_key now."
  exit 1
fi
if [ "$(number "$2")" -le "$(number "$1")" ]; then
  echo "The version has to be higher than the last one."
  exit 1
fi
echo "It can be installed over the last version."
