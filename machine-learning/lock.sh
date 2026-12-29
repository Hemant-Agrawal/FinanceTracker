#!/bin/sh
# Writes requirements.txt with the fingerprint of every file, for both kinds of processor. Needs uv.
set -eu
cd "$(dirname "$0")"
week_ago=$(python3 -c "import datetime as d; print((d.datetime.now(d.timezone.utc) - d.timedelta(days=7)).date())")
uv pip compile requirements.in --universal --python-version 3.13 --generate-hashes --only-binary :all: \
  --exclude-newer "$week_ago" --custom-compile-command ./lock.sh --output-file requirements.txt --quiet
