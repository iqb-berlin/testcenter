#!/usr/bin/env php
<?php
declare(strict_types=1);
/**
 * Verifies that the database holds the schema this release expects.
 *
 * Runs on every backend start (see backend/entrypoint.sh) and never writes to the database.
 * Installing the schema and applying patches is a separate step: backend/initialize.php,
 * reachable as `make testcenter-init`.
 */

if (php_sapi_name() !== 'cli') {
  header('HTTP/1.0 403 Forbidden');
  echo "This is only for usage from command line.";
  exit(1);
}

define('ROOT_DIR', realpath(__DIR__ . '/..'));

require_once __DIR__ . '/vendor/autoload.php';

const FIX_HINT = "Run `make testcenter-init` to bring the database up to date.";

try {
  SystemConfig::readEnvironment();
  DB::connectWithRetries();

  $initDAO = new InitDAO();

  $dbStatus = $initDAO->getDbStatus();
  if ($dbStatus['tables'] == 'empty') {
    CLI::error("The database holds no Testcenter schema.");
    CLI::p(FIX_HINT);
    exit(1);
  }

  if ($dbStatus['tables'] != 'complete') {
    CLI::error("Database schema is incomplete: {$dbStatus['message']}");
    CLI::p(FIX_HINT);
    exit(1);
  }

  $schemaPatch = $initDAO->getSchemaPatch();
  $requiredPatch = SchemaPatches::getRequiredNumber();
  if ($schemaPatch !== $requiredPatch) {
    CLI::error("Database is at schema patch $schemaPatch, this build requires $requiredPatch.");
    CLI::p(FIX_HINT);
    exit(1);
  }

  CLI::success("Database schema is up to date (patch $schemaPatch).");
  exit(0);
} catch (Throwable $e) {
  CLI::error("Could not verify the database schema: {$e->getMessage()}");
  exit(1);
}
