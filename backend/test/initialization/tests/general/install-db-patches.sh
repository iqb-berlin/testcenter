#!/usr/bin/env bash

source backend/test/initialization/functions/functions.sh

(
  echo_h1 "A fresh installation runs no patch that full.sql contains"

  # 0001 would fail on a fresh database: it has no dbSchemaVersion to convert

  php backend/initialize.php
  expect_init_script_ok

  expect_sql_to_return \
    "SELECT value FROM meta WHERE \"metaKey\" = 'schemaPatch'" \
    '[["1"]]'


  echo_h1 "Refuse a database older than 19.2.0 and leave it untouched"

  set_legacy_db_schema_version 19.1.0
  output=$(php backend/initialize.php \
    --dont_create_sample_data)
  expect_init_script_failed
  remove_error_lock
  echo "$output"

  if ! echo "$output" | grep -qF "0001-switch-to-schema-patch-counter.sql: This database is on schema 19.1.0."; then
    echo_fail "The init did not show the patch's own message"
    exit 1
  fi

  expect_sql_to_return \
    "SELECT \"metaKey\", value FROM meta WHERE \"metaKey\" IN ('schemaPatch', 'dbSchemaVersion')" \
    '[["dbSchemaVersion","19.1.0"]]'


  echo_h1 "Switch a database at 19.2.0 to the schema patch counter"

  set_legacy_db_schema_version 19.2.0
  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_ok

  expect_sql_to_return \
    "SELECT \"metaKey\", value FROM meta WHERE \"metaKey\" IN ('schemaPatch', 'dbSchemaVersion')" \
    '[["schemaPatch","1"]]'


  echo_h1 "Apply patches newer than the database, in order"

  create_patch 0002-first-test-patch "INSERT INTO meta (\"metaKey\", value) VALUES ('patch test', '0002');"
  create_patch 0003-second-test-patch "UPDATE meta SET value = value || ',0003' WHERE \"metaKey\" = 'patch test';"

  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_ok

  expect_sql_to_return \
    "SELECT value FROM meta WHERE \"metaKey\" IN ('patch test', 'schemaPatch') ORDER BY \"metaKey\"" \
    '[["0002,0003"],["3"]]'


  echo_h1 "Skip patches the database already has"

  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_ok

  expect_sql_to_return \
    "SELECT value FROM meta WHERE \"metaKey\" = 'patch test'" \
    '[["0002,0003"]]'


  echo_h1 "Stop at a broken patch"

  create_patch 0004-broken-test-patch "totally not valid SQL"
  create_patch 0005-unreached-test-patch "UPDATE meta SET value = value || ',0005' WHERE \"metaKey\" = 'patch test';"

  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_failed
  remove_error_lock

  expect_sql_to_return \
    "SELECT value FROM meta WHERE \"metaKey\" IN ('patch test', 'schemaPatch') ORDER BY \"metaKey\"" \
    '[["0002,0003"],["3"]]'

  remove_patch 0004-broken-test-patch
  remove_patch 0005-unreached-test-patch


  echo_h1 "Refuse a patch file without a number"

  create_patch unnumbered-test-patch "SELECT 1;"
  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_failed
  remove_error_lock
  remove_patch unnumbered-test-patch


  echo_h1 "Refuse two patches with the same number"

  create_patch 0003-duplicate-test-patch "SELECT 1;"
  php backend/initialize.php \
    --dont_create_sample_data
  expect_init_script_failed
  remove_error_lock
)
# wrap all in subshell to catch error returns and clean up afterwards
EXITCODE=$?
remove_error_lock
remove_patch 0002-first-test-patch
remove_patch 0003-second-test-patch
remove_patch 0003-duplicate-test-patch
remove_patch 0004-broken-test-patch
remove_patch 0005-unreached-test-patch
remove_patch unnumbered-test-patch
exit "$EXITCODE"
