<?php

/** @noinspection PhpIllegalPsrClassPathInspection */

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

class SchemaPatchesTest extends TestCase {
  /**
   * A fresh installation gets its schema patch from full.sql and never runs the patches folded
   * into it. If that stamp lags behind the newest patch, such an installation replays patches it
   * already contains; if it is ahead, the backend refuses to start.
   */
  function test_fullSqlStampsTheRequiredNumber(): void {
    $fullSql = file_get_contents(ROOT_DIR . '/scripts/database/full.sql');

    $matches = [];
    $found = preg_match(
      "/insert\s+into\s+meta\s*\([^)]*\)\s*values\s*\(\s*'schemaPatch'\s*,\s*'([^']+)'/i",
      $fullSql,
      $matches
    );

    static::assertSame(1, $found, 'full.sql does not stamp meta.schemaPatch.');
    static::assertSame(
      (string) SchemaPatches::getRequiredNumber(),
      $matches[1],
      'full.sql stamps a different schema patch than the newest one in patches.d.'
    );
  }
}
