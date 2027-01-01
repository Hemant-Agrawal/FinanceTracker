#!/usr/bin/env bash
# Makes the Dart client in openapi/ from the API description of the server. Needs Java 11 or newer, curl and Flutter.
# Run it after that description changed, and commit the result. Nothing in openapi/ is ever changed by hand.
set -euo pipefail
cd "$(dirname "$0")/.."

SPEC=../../packages/contract/openapi.json
VERSION=7.29.0
SHA256=e4eec5f1bb97f11f625822089f2cfe03fe3d8ac7e1fd7af23921bc39cc502139

# Two changed templates. In an enum, a value that only a newer server knows becomes unknownDefaultOpenApi, and not an
# error. In a class, an optional field that is empty is left out: the server refuses null for it, and an empty list would
# take away what is there. Only where the server asks for the field, such as a budget for everything, is it sent.
jar="${XDG_CACHE_HOME:-$HOME/.cache}/richebutler/openapi-generator-$VERSION.jar"
if [ ! -f "$jar" ]; then
  mkdir -p "$(dirname "$jar")"
  curl -fsSL -o "$jar.part" \
    "https://repo1.maven.org/maven2/org/openapitools/openapi-generator-cli/$VERSION/openapi-generator-cli-$VERSION.jar"
  mv "$jar.part" "$jar"
fi
sum() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1; }
if [ "$(sum "$jar")" != "$SHA256" ]; then
  echo "The generator is not the file that was expected. Delete $jar and try again." >&2
  exit 1
fi

rm -rf openapi
java -jar "$jar" generate --generator-name dart --input-spec "$SPEC" --output openapi --template-dir tool/client-templates \
  --additional-properties=pubName=richebutler_api,pubDescription='Made from the API description of the server',hideGenerationTimestamp=true,enumUnknownDefaultCase=true \
  --global-property=apiTests=false,modelTests=false,apiDocs=false,modelDocs=false
rm -rf openapi/.travis.yml openapi/git_push.sh openapi/test openapi/doc openapi/README.md openapi/.gitignore
# A test compares this with the description, so a forgotten run is noticed.
sum "$SPEC" > openapi/spec.sha256
dart format --page-width 120 openapi/lib > /dev/null
flutter pub get > /dev/null
