<?php
declare(strict_types=1);
/** @noinspection PhpUnhandledExceptionInspection */

use PHPUnit\Framework\TestCase;

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
class DAOTest extends TestCase {
  private DAO $dbc;

  function setUp(): void {
    require_once "test/unit/TestDB.class.php";

    TestDB::setUp();
    $this->dbc = new DAO();
    $this->dbc->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');
  }

  function tearDown(): void {
    unset($this->dbc);
  }

  public function test_getMeta(): void {
    $result = $this->dbc->getMeta(['cat1']);
    $expectation = [
      'cat1' => [
        'keyA' => 'valueA',
        'keyB' => 'valueB'
      ]
    ];
    static::assertEquals($expectation, $result);

    $result = $this->dbc->getMeta(['cat1', 'cat2']);
    $expectation = [
      'cat1' => [
        'keyA' => 'valueA',
        'keyB' => 'valueB'
      ],
      'cat2' => [
        'keyA' => 'valueA',
        'keyB' => 'valueB'
      ]
    ];
    static::assertEquals($expectation, $result);
  }

  public function test_setMeta(): void {
    $this->dbc->setMeta('new', 'aKey', 'aValue');
    $result = $this->dbc->getMeta(['new']);
    $expectation = [
      'new' => [
        'aKey' => 'aValue',
      ]
    ];
    static::assertEquals($expectation, $result);

    $this->dbc->setMeta('new', 'aKey', 'newValue');
    $result = $this->dbc->getMeta(['new']);
    $expectation = [
      'new' => [
        'aKey' => 'newValue',
      ]
    ];
    static::assertEquals($expectation, $result);
  }

  public function test_getTestFullState(): void {
    $result = $this->dbc->getTestFullState(['testState' => '{"A":"B"}', "locked" => true, "running" => true]);
    static::assertSame(["A" => "B", "status" => 'locked'], $result);

    $result = $this->dbc->getTestFullState(['testState' => '{"A":"B"}', "locked" => false, "running" => false]);
    static::assertSame(["A" => "B", "status" => 'pending'], $result);

    $result = $this->dbc->getTestFullState(['testState' => '{"A":"B"}', "locked" => false, "running" => true]);
    static::assertSame(["A" => "B", "status" => 'running'], $result);

    $result = $this->dbc->getTestFullState(['testState' => '{"A":"B"}', "locked" => true, "running" => false]);
    static::assertSame(["A" => "B", "status" => 'locked'], $result);
  }
}
