#!/bin/sh
# Looks for known vulnerabilities in a Docker image: its system packages and Node itself. Fails when a serious one has a
# fix. The app's own libraries are bundled into one file, where a scanner cannot see them. `npm audit` checks those.
#
#   .github/scan-image.sh financetracker:check          an image on this computer
#   .github/scan-image.sh registry:ghcr.io/owner/name   a published one
set -eu
here=$(cd "$(dirname "$0")" && pwd)
docker build --quiet --tag financetracker-scanner "$here/scanner" >/dev/null

case $1 in
  registry:*)
    docker run --rm financetracker-scanner --quiet "$1" --only-fixed --fail-on high
    ;;
  *)
    # Handed over as a file, so the scanner needs no access to Docker.
    folder=$(mktemp -d)
    trap 'rm -rf "$folder"' EXIT
    docker save "$1" --output "$folder/image.tar"
    chmod -R a+rX "$folder"
    docker run --rm --volume "$folder:/scan:ro" financetracker-scanner \
      --quiet docker-archive:/scan/image.tar --only-fixed --fail-on high
    ;;
esac
