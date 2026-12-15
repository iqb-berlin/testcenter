<?php
declare(strict_types=1);
/** @noinspection PhpUnhandledExceptionInspection */

use PHPUnit\Framework\TestCase;

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
class TestDAOTest extends TestCase {
  private TestDAO $dbc;

  function setUp(): void {
    require_once "test/unit/TestDB.class.php";

    TestDB::setUp();
    $this->dbc = new TestDAO();
    $this->dbc->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');
  }

  function tearDown(): void {
    unset($this->dbc);
  }

  function test_getTestState() {
    $expected = ['CURRENT_UNIT_ID' => 'UNIT_1'];
    $result = $this->dbc->getTestState(1);

    static::assertEquals($expected, $result);

    $expected = [];
    $result = $this->dbc->getTestState(3);

    static::assertEquals($expected, $result);
  }

  function test_getOrCreateTest() {
    $created = $this->dbc->getOrCreateTest(2, new TestName('BOOKLET.SAMPLE-1'), 'new label');
    static::assertEquals('BOOKLET.SAMPLE-1', $created->name);
    static::assertEquals('new label', $created->label);
    static::assertFalse($created->locked);

    $again = $this->dbc->getOrCreateTest(2, new TestName('BOOKLET.SAMPLE-1'), 'other label');
    static::assertEquals($created->id, $again->id);
    static::assertEquals('new label', $again->label);

    $existing = $this->dbc->getOrCreateTest(1, new TestName('BOOKLET.SAMPLE-1'), 'other label');
    static::assertEquals(2, $existing->id);
    static::assertEquals('second test label', $existing->label);
  }

  function test_addTestLogs() {
    $testId = 1;
    $logKey = 'LOG_KEY_TEST';
    $timestamp = 1623456789;
    $logContent = 'This is a log entry test.';

    // Add the log
    $this->dbc->addTestLogs([new TestLog($testId, $logKey, $timestamp, json_encode($logContent))]);

    // Verify log addition (use mock DB or predefined assertions)
    $expectedLog = [
      [
        'logentry' => 'sample log entry',
        'timestamp' => 1597903000000
      ],
      [
        'logentry' => $logKey . ' : ' . json_encode($logContent),
        'timestamp' => $timestamp
      ]
    ];

    $actualLog = $this->dbc->_(
      'select logentry, timestamp from test_logs where booklet_id = :id',
      [':id' => $testId],
      true
    );

    static::assertNotEmpty($actualLog);
    static::assertEquals($expectedLog, $actualLog);

    // Add a log without content
    $emptyContent = '';
    $this->dbc->addTestLogs([new TestLog($testId, $logKey, $timestamp, $emptyContent)]);

    $expectedLogEmptyContent = [
      'logentry' => $logKey,
      'timestamp' => $timestamp
    ];

    $actualLogEmptyContent = $this->dbc->_(
      'select logentry, timestamp from test_logs where booklet_id = :id and logentry = :logentry',
      [':id' => $testId, ':logentry' => $logKey]
    );

    static::assertNotEmpty($actualLogEmptyContent);
    static::assertEquals($expectedLogEmptyContent, $actualLogEmptyContent);
  }

  function test_addTestLogs_rejectsNonTestLogElements() {
    $testId = 1;
    $logKey = 'LOG_KEY_REJECTED';
    $unitLog = new UnitLog($testId, 'UNIT_1', 'UNIT_1', $logKey, 1623456789, '');

    try {
      $this->dbc->addTestLogs([new TestLog($testId, $logKey, 1623456789, ''), $unitLog]);
      static::fail('Expected InvalidArgumentException');
    } catch (InvalidArgumentException) {
    }

    $writtenLogs = $this->dbc->_(
      'select logentry from test_logs where booklet_id = :id and logentry = :logentry',
      [':id' => $testId, ':logentry' => $logKey],
      true
    );
    static::assertEmpty($writtenLogs);
  }

  function test_getUnitState() {
    $expected = ['SOME_STATE' => 'WHATEVER'];
    $result = $this->dbc->getUnitState(1, 'UNIT_1');
    static::assertEquals($expected, $result);

    $expected = [];
    $result = $this->dbc->getUnitState(999, 'UNIT_1');
    static::assertEquals($expected, $result);

    $expected = [];
    $result = $this->dbc->getUnitState(1, 'not_existing_unit');
    static::assertEquals($expected, $result);
  }

  function test_updateTestState() {
    $testStatePatch = [
      [
        'key' => 'some_entry',
        'content' => 'some_content',
        'timeStamp' => 1
      ],
      [
        'key' => 'with_encoded_json_content',
        'content' => '{"a":"b"}',
        'timeStamp' => 2
      ]
    ];

    $expected = [
      'CURRENT_UNIT_ID' => 'UNIT_1',
      'some_entry' => 'some_content',
      'with_encoded_json_content' => '{"a":"b"}'
    ];

    $result = $this->dbc->updateTestState(1, $testStatePatch);
    static::assertEquals($expected, $result);

    $resultFromGet = $this->dbc->getTestState(1);
    static::assertEquals($result, $resultFromGet);

    $updateState = [
      [
        'key' => 'some_entry',
        'content' => 'new_content',
        'timeStamp' => 3
      ],
      [
        'key' => 'new_entry',
        'content' => 'anything',
        'timeStamp' => 4
      ]
    ];

    $expectedAfterUpdate = [
      'CURRENT_UNIT_ID' => 'UNIT_1',
      'some_entry' => 'new_content',
      'with_encoded_json_content' => '{"a":"b"}',
      'new_entry' => 'anything'
    ];

    $resultAfterUpdate = $this->dbc->updateTestState(1, $updateState);
    static::assertEquals($expectedAfterUpdate, $resultAfterUpdate);

    $resultFromGetAfterUpdate = $this->dbc->getTestState(1);
    static::assertEquals($resultAfterUpdate, $resultFromGetAfterUpdate);
  }

  function test_updateUnitState() {
    $testState = [
      [
        'key' => 'some_entry',
        'content' => 'some_content',
        'timeStamp' => 1
      ],
      [
        'key' => 'with_encoded_json_content',
        'content' => '{"a":"b"}',
        'timeStamp' => 2
      ]
    ];

    $expected = [
      'SOME_STATE' => 'WHATEVER',
      'some_entry' => 'some_content',
      'with_encoded_json_content' => '{"a":"b"}'
    ];

    $result = $this->dbc->updateUnitState(1, 'UNIT_1', $testState, 'UNIT_1');
    static::assertEquals($expected, $result);

    $resultFromGet = $this->dbc->getUnitState(1, 'UNIT_1');
    static::assertEquals($result, $resultFromGet);

    $updateState = [
      [
        'key' => 'some_entry',
        'content' => 'new_content',
        'timeStamp' => 3
      ],
      [
        'key' => 'new_entry',
        'content' => 'anything',
        'timeStamp' => 4
      ]
    ];

    $expectedAfterUpdate = [
      'SOME_STATE' => 'WHATEVER',
      'some_entry' => 'new_content',
      'with_encoded_json_content' => '{"a":"b"}',
      'new_entry' => 'anything',
    ];

    $resultAfterUpdate = $this->dbc->updateUnitState(1, 'UNIT_1', $updateState, 'UNIT_1');
    static::assertEquals($expectedAfterUpdate, $resultAfterUpdate);

    $resultFromGetAfterUpdate = $this->dbc->getUnitState(1, 'UNIT_1');
    static::assertEquals($resultAfterUpdate, $resultFromGetAfterUpdate);
  }

  function test_updateUnitState_confusedOrder() {
    $updateState = [
      [
        'key' => 'my_entry',
        'content' => 'initial',
        'timeStamp' => 3
      ]
    ];
    $expectedAfterUpdate = [
      'my_entry' => 'initial',
      'SOME_STATE' => 'WHATEVER'
    ];
    $resultAfterUpdate = $this->dbc->updateUnitState(1, 'UNIT_1', $updateState, 'UNIT_1');
    static::assertEquals($expectedAfterUpdate, $resultAfterUpdate);

    $updateState = [
      [
        'key' => 'my_entry',
        'content' => 'ignored, because it\'s older than last update',
        'timeStamp' => 2
      ]
    ];
    $resultAfterUpdate = $this->dbc->updateUnitState(1, 'UNIT_1', $updateState, 'UNIT_1');
    static::assertEquals($expectedAfterUpdate, $resultAfterUpdate);


    $updateState = [
      [
        'key' => 'my_entry',
        'content' => 'applied',
        'timeStamp' => 4
      ]
    ];
    $expectedAfterUpdate = [
      'my_entry' => 'applied',
      'SOME_STATE' => 'WHATEVER'
    ];
    $resultAfterUpdate = $this->dbc->updateUnitState(1, 'UNIT_1', $updateState, 'UNIT_1');
    static::assertEquals($expectedAfterUpdate, $resultAfterUpdate);
  }

  function test_getCommands() {
    $expected = [
      new Command(1, 'COMMAND_C', 1597903000),
      new Command(3, 'COMMAND_D', 1597904000, 'param1', 'param2'),
    ];
    $result = $this->dbc->getCommands(1, 4);

    static::assertEquals($expected, $result);

    $expected = [
      new Command(2, 'COMMAND_A', 1597900000, 'param1'),
      new Command(4, 'COMMAND_B', 1597901000),
      new Command(1, 'COMMAND_C', 1597903000),
      new Command(3, 'COMMAND_D', 1597904000, 'param1', 'param2'),
    ];
    $result = $this->dbc->getCommands(1);

    static::assertEquals($expected, $result);

    $expected = [
      new Command(1, 'COMMAND_X', 1597902000)
    ];
    $result = $this->dbc->getCommands(2);
    static::assertEquals($expected, $result);

    $expected = [];
    $result = $this->dbc->getCommands(3);
    static::assertEquals($expected, $result);

    $expected = [];
    $result = $this->dbc->getCommands(1, 3);
    static::assertEquals($expected, $result);

    // command 1 was sent to test 1 and test 2, so the id alone matches two rows with different timestamps
    $expected = [
      new Command(3, 'COMMAND_D', 1597904000, 'param1', 'param2')
    ];
    $result = $this->dbc->getCommands(1, 1);
    static::assertEquals($expected, $result);
  }

  function test_getDataParts() {
    $expected = [
      'dataParts' => [
        'all' => '{"name":"Elias Example","age":35}',
        'other' => '{"other":"stuff"}'
      ],
      'dataType' => 'the-response-type'
    ];
    $result = $this->dbc->getDataParts(1, 'UNIT.SAMPLE');
    static::assertEquals($expected, $result);
  }

  function test_updateDataParts() {
    // Test with multiple data parts to update
    $this->dbc->updateDataParts(
      1,
      'UNIT.SAMPLE',
      'UNIT.SAMPLE',
      [
        'other' => '{"other": "overwritten"}',
        'added' => '{"stuff": "added"}'
      ],
      'the-response-type',
      1597903001000
    );
    $expected = [
      'dataParts' => [
        'all' => '{"name":"Elias Example","age":35}',
        'other' => '{"other": "overwritten"}',
        'added' => '{"stuff": "added"}'
      ],
      'dataType' => 'the-response-type'
    ];
    $result = $this->dbc->getDataParts(1, 'UNIT.SAMPLE');
    static::assertEquals($expected, $result);

    // Test with an empty data parts array
    $this->dbc->updateDataParts(
      1,
      'UNIT.SAMPLE',
      'UNIT.SAMPLE',
      [],
      'the-response-type',
      1597903002000
    );
    $expectedEmptyUpdate = [
      'dataParts' => [
        'all' => '{"name":"Elias Example","age":35}',
        'other' => '{"other": "overwritten"}',
        'added' => '{"stuff": "added"}'
      ],
      'dataType' => 'the-response-type'
    ];
    $resultEmptyUpdate = $this->dbc->getDataParts(1, 'UNIT.SAMPLE');
    static::assertEquals($expectedEmptyUpdate, $resultEmptyUpdate);

    // Test overwrite of existing data parts
    $this->dbc->updateDataParts(
      1,
      'UNIT.SAMPLE',
      'UNIT.SAMPLE',
      [
        'other' => '{"other": "new_overwrite"}'
      ],
      'new-response-type',
      1597903003000
    );
    $expectedOverwrite = [
      'dataParts' => [
        'all' => '{"name":"Elias Example","age":35}',
        'other' => '{"other": "new_overwrite"}',
        'added' => '{"stuff": "added"}'
      ],
      'dataType' => 'the-response-type' // TODO see getDataParts()
    ];
    $resultOverwrite = $this->dbc->getDataParts(1, 'UNIT.SAMPLE');
    static::assertEquals($expectedOverwrite, $resultOverwrite);
  }

  function test_updateDataParts_beforeFirstUnitState() {
    $this->dbc->updateDataParts(
      1,
      'alias',
      'UNIT.ORIGINAL',
      ['all' => '{"a":"b"}'],
      'the-response-type',
      1597903001000
    );
    $this->dbc->updateUnitState(
      1,
      'alias',
      [['key' => 'PLAYER', 'content' => 'RUNNING', 'timeStamp' => 1597903002000]],
      'UNIT.ORIGINAL'
    );

    static::assertEquals(['all' => '{"a":"b"}'], $this->dbc->getDataParts(1, 'alias')['dataParts']);
    static::assertEquals(['PLAYER' => 'RUNNING'], $this->dbc->getUnitState(1, 'alias'));
    static::assertEquals(
      ['original_unit_id' => 'UNIT.ORIGINAL'],
      $this->dbc->_("select original_unit_id from units where test_id = 1 and name = 'alias'")
    );
  }

  function test_addUnitLogs() {
    $testId = 1;
    $unitName = 'UNIT_1';
    $logKey = 'UNIT_LOG_KEY';
    $timestamp = 1623456789;
    $logContent = 'This is a unit log entry test.';

    // Add the log with content
    $this->dbc->addUnitLogs([new UnitLog($testId, $unitName, $unitName, $logKey, $timestamp, $logContent)]);

    // Verify log addition
    $expectedLog = [
      'logentry' => $logKey . ' = ' . $logContent,
      'timestamp' => $timestamp
    ];

    $actualLog = $this->dbc->_(
      'select logentry, timestamp from unit_logs where unit_name = :unitName and test_id = :testId',
      [':unitName' => $unitName, ':testId' => $testId]
    );

    static::assertNotEmpty($actualLog);
    static::assertEquals($expectedLog, $actualLog);

    // Add a log without content
    $emptyContent = '';
    $this->dbc->addUnitLogs([new UnitLog($testId, $unitName, $unitName, $logKey, $timestamp, $emptyContent)]);

    $expectedLogEmptyContent = [
      'logentry' => $logKey,
      'timestamp' => $timestamp
    ];

    $actualLogEmptyContent = $this->dbc->_(
      'select logentry, timestamp from unit_logs where unit_name = :unitName and test_id = :testId and logentry = :logkey',
      [':unitName' => $unitName, ':testId' => $testId, ':logkey' => $logKey]
    );

    static::assertNotEmpty($actualLogEmptyContent);
    static::assertEquals($expectedLogEmptyContent, $actualLogEmptyContent);
  }

  function test_addUnitLogs_beforeFirstUnitState() {
    $this->dbc->addUnitLogs([
      new UnitLog(1, 'alias_a', 'UNIT.A', 'LOG_A1', 1623456789),
      new UnitLog(1, 'alias_b', 'UNIT.B', 'LOG_B', 1623456789),
      new UnitLog(1, 'alias_a', 'UNIT.A', 'LOG_A2', 1623456789)
    ]);

    static::assertEquals(
      [
        ['name' => 'alias_a', 'original_unit_id' => 'UNIT.A', 'logentry' => 'LOG_A1'],
        ['name' => 'alias_a', 'original_unit_id' => 'UNIT.A', 'logentry' => 'LOG_A2'],
        ['name' => 'alias_b', 'original_unit_id' => 'UNIT.B', 'logentry' => 'LOG_B']
      ],
      $this->dbc->_(
        "select units.name, units.original_unit_id, unit_logs.logentry
        from units
          inner join unit_logs on unit_logs.test_id = units.test_id and unit_logs.unit_name = units.name
        where units.test_id = 1 and units.name like 'alias_%'
        order by units.name, unit_logs.logentry",
        [],
        true
      )
    );
  }

  function test_addUnitLogs_rejectsNonUnitLogElements() {
    $testId = 1;
    $unitName = 'UNIT_1';
    $logKey = 'UNIT_LOG_KEY_REJECTED';
    $testLog = new TestLog($testId, $logKey, 1623456789, '');

    try {
      $this->dbc->addUnitLogs([new UnitLog($testId, $unitName, $unitName, $logKey, 1623456789, ''), $testLog]);
      static::fail('Expected InvalidArgumentException');
    } catch (InvalidArgumentException) {
    }

    $writtenLogs = $this->dbc->_(
      'select logentry from unit_logs where unit_name = :unitName and test_id = :testId and logentry = :logkey',
      [':unitName' => $unitName, ':testId' => $testId, ':logkey' => $logKey],
      true
    );
    static::assertEmpty($writtenLogs);
  }

}
