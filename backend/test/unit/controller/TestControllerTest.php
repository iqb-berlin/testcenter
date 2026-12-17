<?php /** @noinspection PhpUnhandledExceptionInspection */

declare(strict_types=1);

use Mockery\Adapter\Phpunit\MockeryPHPUnitIntegration;
use PHPUnit\Framework\TestCase;

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
final class TestControllerTest extends TestCase {
  use MockeryPHPUnitIntegration;

  private TestDAO $testDAO;

  function setUp(): void {
    require_once "test/unit/TestDB.class.php";
    require_once "test/unit/test-helper/RequestCreator.class.php";
    require_once "test/unit/test-helper/ResponseCreator.class.php";

    TestDB::setUp();
    $this->testDAO = new TestDAO();
    $this->testDAO->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');

    Mockery::mock('overload:' . BroadcastService::class)->allows('sessionChange')->andReturn(null);
  }

  function test_postConnectionLost_marksTheConnectionOfTheTestAsLost(): void {
    $response = TestController::postConnectionLost(
      RequestCreator::create('POST', '/test/1/connection-lost')->withAttribute('test_id', '1'),
      ResponseCreator::createEmpty()
    );

    static::assertEquals(200, $response->getStatusCode());
    static::assertEquals('LOST', $this->testDAO->getTestState(1)['CONNECTION'] ?? null);
  }
}
