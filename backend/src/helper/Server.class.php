<?php
/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);
// TODO unit test

class Server {
  public const string INTERNAL_URL = 'http://backend:8080';

  static function getUrl(array $senv = null): string {
    $senv ??= $_SERVER;

    $ssl = (!empty($senv['HTTPS']) && $senv['HTTPS'] == 'on');

    $sp = strtolower($senv['SERVER_PROTOCOL']);
    $protocol = $senv['HTTP_X_FORWARDED_PROTO'] ??
      substr($sp, 0, strpos($sp, '/')) . (($ssl) ? 's' : '');

    $port = $senv['SERVER_PORT'];
    $port = ((!$ssl && $port == '80') || ($ssl && $port == '443')) ? '' : ':' . $port;

    $host = $senv['HTTP_X_FORWARDED_HOST'] ?? $senv['HTTP_HOST'] ?? ($senv['SERVER_NAME'] . $port);

    $prefix = $senv['HTTP_X_FORWARDED_PREFIX'] ?? '';

    $folder = str_replace('/index.php', '', $senv['SCRIPT_NAME']);

    return $protocol . '://' . $host . $prefix . $folder;
  }

  static function getProjectPath(array $senv = null): string {
    $senv ??= $_SERVER;

    // dirname is quite a strange function
    $returnPath = str_ends_with($senv['PHP_SELF'], '/') ? $senv['PHP_SELF'] : dirname($senv['PHP_SELF']);
    $returnPath = str_ends_with($returnPath, '/') ? substr($returnPath, 0, -1) : $returnPath;
    return $returnPath === '.' ? '' : $returnPath;
  }
}
