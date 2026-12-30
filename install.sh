#!/bin/sh
# Installs RicheButler with Docker into the folder "richebutler", or starts it when it is already there.
#   curl -fsSL https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download/install.sh | sh
# It never changes a file that exists, and does not need sudo. Guide: https://hemant-agrawal.github.io/RicheButler/docs/
set -eu

SOURCE="${RICHEBUTLER_SOURCE:-https://github.com/Hemant-Agrawal/RicheButler/releases/latest/download}"
GUIDE=https://hemant-agrawal.github.io/RicheButler/docs
FOLDER=richebutler

say() { printf '%s\n' "$*"; }
fail() {
  printf '\nStopped: %s\n' "$*" >&2
  exit 1
}

check_docker() {
  command -v docker >/dev/null 2>&1 || fail "Docker is missing. Install it first: https://docs.docker.com/engine/install/"
  docker compose version >/dev/null 2>&1 ||
    fail "Docker Compose is missing or too old. Install Docker as described here: https://docs.docker.com/engine/install/"
  problem=$(docker info --format '{{.ServerVersion}}' 2>&1 </dev/null) || fail "Docker does not answer. Is it running, and may you use it?
$problem"
  say "✓ Docker is ready"
}

download() {
  if command -v curl >/dev/null 2>&1; then curl -fsSL "$SOURCE/$1" -o "$2"; else wget -q "$SOURCE/$1" -O "$2"; fi ||
    fail "Could not download $SOURCE/$1"
  [ -s "$2" ] || fail "The download of $1 is empty."
}

# 64 letters and numbers, from the system's own source of randomness.
secret() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

create_files() {
  # With a new secret and password, data from an earlier install could not be opened.
  # The last two are the names of older versions.
  if [ -n "${COMPOSE_PROJECT_NAME:-}" ]; then
    volumes="${COMPOSE_PROJECT_NAME}_postgres-data"
  else
    volumes="richebutler_postgres-data richebutler_database financetracker_database"
  fi
  for volume in $volumes; do
    if docker volume inspect "$volume" >/dev/null 2>&1; then
      fail "There is data from an earlier install on this computer ($volume), and nothing was changed.
Go to the folder with its .env file and run: docker compose up -d
More: $GUIDE/server/update/"
    fi
  done
  mkdir -p "$FOLDER"
  # Built under other names, so an interrupted download never looks like an install.
  part="$FOLDER/.new"
  rm -rf "$part"
  mkdir "$part"
  trap 'rm -rf "$part"' EXIT
  download docker-compose.yml "$part/docker-compose.yml"
  download example.env "$part/example.env"
  app_secret=$(secret)
  database_password=$(secret)
  [ "${#app_secret}${#database_password}" = 6464 ] || fail "Could not create the secrets."
  # Only this user may read it.
  (
    umask 077
    sed -e "s/^APP_SECRET=.*/APP_SECRET=$app_secret/" \
      -e "s/^DB_PASSWORD=.*/DB_PASSWORD=$database_password/" "$part/example.env" >"$part/.env"
  )
  grep -q "^APP_SECRET=$app_secret\$" "$part/.env" || fail "The downloaded settings have no place for the secret."
  mv "$part/docker-compose.yml" "$FOLDER/docker-compose.yml"
  mv "$part/.env" "$FOLDER/.env"
  rm -rf "$part"
  trap - EXIT
  say "✓ Created $FOLDER/docker-compose.yml"
  say "✓ Created $FOLDER/.env, with new secrets"
}

start() {
  say "Starting. The first time, this downloads the app and can take a few minutes."
  # An old image from an earlier install may not know the new settings. Tests bring their own.
  if [ "$is_new" = yes ] && [ -z "${RICHEBUTLER_SOURCE:-}" ]; then
    docker compose pull </dev/null || fail "The download did not finish. Run this command again."
  fi
  docker compose up -d --wait </dev/null || fail "It did not start. The reason is in the lines above, or in the log:
  cd $FOLDER && docker compose logs richebutler-server --tail 50
Is port 7227 taken? In $FOLDER/docker-compose.yml, change 7227:3000 to 7228:3000, and run this command again.
More help: $GUIDE/server/troubleshooting/"
}

show_result() {
  port=$(docker compose port richebutler-server 3000 </dev/null | sed -n '1s/.*://p')
  address=$( (hostname -I || ipconfig getifaddr en0 || ipconfig getifaddr en1) 2>/dev/null | awk 'NR == 1 { print $1 }') || true
  say ""
  say "RicheButler is running:  http://localhost:$port"
  [ -z "$address" ] || say "From another device:     http://$address:$port"
  say ""
  say "1. Open it now and create your login. The first person to do this is the admin."
  say "2. Save a copy of $FOLDER/.env in a safe place. Saved cards cannot be read without its APP_SECRET."
  say ""
  say "Stop it:  cd $FOLDER && docker compose down"
  say "Update:   cd $FOLDER && docker compose pull && docker compose up -d"
}

main() {
  is_new=no
  check_docker
  for old in compose.yaml compose.yml; do
    [ ! -e "$FOLDER/$old" ] || fail "$FOLDER has a $old from an earlier install. How to update it: $GUIDE/server/update/"
  done
  if [ -e "$FOLDER/docker-compose.yml" ] && [ -e "$FOLDER/.env" ]; then
    say "✓ Already set up in $FOLDER. Its files stay as they are"
  elif [ -e "$FOLDER/docker-compose.yml" ] || [ -e "$FOLDER/.env" ]; then
    fail "$FOLDER has only one of docker-compose.yml and .env, and nothing was changed. Add the other one: $GUIDE/start/install/"
  else
    create_files
    is_new=yes
  fi
  cd "$FOLDER"
  start
  show_result
}

# At the very end, so nothing runs when only a part of this file arrived.
main
