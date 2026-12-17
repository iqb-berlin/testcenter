<?php
/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);
// TODO unit test

class Server {
  public const string INTERNAL_URL = 'http://backend:8080';

  static function getProjectPath(array $senv = null): string {
    $senv ??= $_SERVER;

    // dirname is quite a strange function
    $returnPath = str_ends_with($senv['PHP_SELF'], '/') ? $senv['PHP_SELF'] : dirname($senv['PHP_SELF']);
    $returnPath = str_ends_with($returnPath, '/') ? substr($returnPath, 0, -1) : $returnPath;
    return $returnPath === '.' ? '' : $returnPath;
  }
}
