<?php
declare(strict_types=1);

/**
 * The database schema patches in `scripts/database/patches.d`.
 *
 * Every schema change is a patch of its own, named `NNNN-short-name.sql`: a four-digit counter
 * followed by a description. `meta.schemaPatch` holds the number of the last patch a database has
 * received; InitDAO::installPatches() runs every patch with a higher number. A fresh installation
 * gets that number from `scripts/database/full.sql`, which already contains every patch.
 *
 * The highest number in the folder is the schema this build requires.
 */
class SchemaPatches {
  const DIR = ROOT_DIR . '/scripts/database/patches.d';

  private const FILE_NAME_PATTERN = '/^(\d{4})-[a-z0-9-]+\.sql$/';

  /**
   * @return array<int, string> patch file names by their number, ascending
   */
  static function findAll(): array {
    $patches = [];

    foreach (Folder::glob(self::DIR, '*.sql') as $path) {
      $fileName = basename($path);

      $matches = [];
      if (!preg_match(self::FILE_NAME_PATTERN, $fileName, $matches)) {
        throw new Exception("Schema patch `$fileName` is not named `NNNN-short-name.sql`.");
      }

      $number = (int) $matches[1];
      if (isset($patches[$number])) {
        throw new Exception("Schema patches `$patches[$number]` and `$fileName` share the number $number.");
      }

      $patches[$number] = $fileName;
    }

    ksort($patches);
    return $patches;
  }

  static function getRequiredNumber(): int {
    $patches = self::findAll();
    return $patches ? array_key_last($patches) : 0;
  }
}
