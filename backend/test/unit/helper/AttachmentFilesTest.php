<?php
declare(strict_types=1);
/** @noinspection PhpUnhandledExceptionInspection */

use org\bovigo\vfs\vfsStream;
use PHPUnit\Framework\TestCase;

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
class AttachmentFilesTest extends TestCase {
  private TestDAO $dbc;

  function setUp(): void {
    require_once "test/unit/TestDB.class.php";

    TestDB::setUp();
    $this->dbc = new TestDAO();
    $this->dbc->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');
    vfsStream::setup('root', 0o777, ['upload.png' => 'image']);
  }

  function tearDown(): void {
    unset($this->dbc);
  }

  function test_importFiles_rejectsAttachmentOfUnitWithoutRow() {
    // attachments know a unit by the id of its file, but the test stores it under its alias
    $this->dbc->_("insert into units (test_id, name, original_unit_id) values (1, 'review-alias', 'REVIEW.UNIT')");
    $attachment = new Attachment(
      '1:REVIEW.UNIT:v1',
      'capture-image',
      'missing',
      [],
      null,
      'sample_group',
      'Sample Group',
      'sample_user',
      'xxx',
      'first test label',
      'first sample test',
      'REVIEW.UNIT'
    );

    try {
      AttachmentFiles::importFiles(1, ['vfs://root/upload.png'], $attachment, 'image');
      static::fail('Expected HttpError');
    } catch (HttpError $error) {
      static::assertSame(404, $error->getCode());
    }

    static::assertEquals(
      [['name' => 'review-alias']],
      $this->dbc->_("select name from units where test_id = 1 and original_unit_id = 'REVIEW.UNIT'", [], true)
    );
    static::assertNull($this->dbc->_("select name from units where test_id = 1 and name = 'REVIEW.UNIT'"));
    static::assertDirectoryDoesNotExist('vfs://root/data/ws_1/UnitAttachments');
  }
}
