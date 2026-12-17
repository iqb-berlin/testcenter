#!/usr/bin/env bash

# Migration for the renaming of `HOSTNAME` to `DOMAIN`.
#
# `HOSTNAME` is also set by the operating system. Docker Compose prefers variables of the shell over
# those of '--env-file', so where the shell exports `HOSTNAME` (RHEL-based distributions, inside
# containers), Compose built the routing rules of Traefik from the machine's name. This script
# renames the key in an existing '.env.prod'.
#
# 'scripts/updater.sh' runs this script from the installation directory, in the backup phase,
# after the installation directory and the data backup have been created. It evaluates the exit
# status, so a failed step must not exit with 0.

declare TARGET_VERSION
TARGET_VERSION=$(basename "${0}" .sh)
declare ENV_FILE='.env.prod'

declare HAS_ERRORS=false

fail() {
  printf -- "      - ERROR: %s\n" "${1}"

  HAS_ERRORS=true
}

migrate_env_file() {
  printf "      Rename 'HOSTNAME' in '%s' ...\n" "${ENV_FILE}"

  if [ ! -f "${ENV_FILE}" ]; then
    fail "'${ENV_FILE}' does not exist in '${PWD}'."
    printf "\n"

    return 0
  fi

  if ! grep -q '^HOSTNAME=' "${ENV_FILE}"; then
    printf "      Renaming of 'HOSTNAME' done.\n\n"

    return 0
  fi

  if grep -q '^DOMAIN=' "${ENV_FILE}"; then
    fail "'${ENV_FILE}' contains both 'HOSTNAME' and 'DOMAIN'. Keep 'DOMAIN' with the right value."
    printf "\n"

    return 0
  fi

  # '-i.bak' plus 'rm' keeps this working with GNU and BSD sed.
  if sed -i.bak 's/^HOSTNAME=/DOMAIN=/' "${ENV_FILE}"; then
    rm -f "${ENV_FILE}.bak"
    printf -- "      - 'HOSTNAME' renamed to 'DOMAIN'.\n"
  else
    fail "'HOSTNAME' could not be renamed in '${ENV_FILE}'."
  fi

  printf "      Renaming of 'HOSTNAME' done.\n\n"
}

main() {
  printf "    Applying patch: %s ...\n" "${TARGET_VERSION}"

  migrate_env_file

  if ${HAS_ERRORS}; then
    printf "    Patch %s applied with errors.\n" "${TARGET_VERSION}"

    exit 1
  fi

  printf "    Patch %s applied.\n" "${TARGET_VERSION}"
}

main
