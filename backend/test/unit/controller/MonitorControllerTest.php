<?php /** @noinspection PhpUnhandledExceptionInspection */

declare(strict_types=1);

use Mockery\Adapter\Phpunit\MockeryPHPUnitIntegration;
use Mockery\MockInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Slim\Exception\HttpForbiddenException;
use Slim\Exception\HttpNotFoundException;
use Slim\Http\Response;

class MonitorControllerInjector extends MonitorController {
  public static function injectAdminDAO(AdminDAO $adminDAO): void {
    MonitorController::$_adminDAO = $adminDAO;
  }

  public static function injectTestDAO(TestDAO $testDAO): void {
    MonitorController::$_testDAO = $testDAO;
  }
}

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
final class MonitorControllerTest extends TestCase {
  use MockeryPHPUnitIntegration;

  private const array OWN_GROUP = ['workspaceId' => 1, 'groupName' => 'sample_group'];
  private const array OTHER_GROUP = ['workspaceId' => 1, 'groupName' => 'other_group'];

  private BroadcastService|MockInterface $broadcastServiceMock;

  function setUp(): void {
    require_once "test/unit/test-helper/RequestCreator.class.php";
    require_once "test/unit/test-helper/ResponseCreator.class.php";

    $this->broadcastServiceMock = Mockery::mock('overload:' . BroadcastService::class);
  }

  /**
   * @param string[] $groupNames
   */
  private function putCommand(
    string $testIds,
    AdminDAO|MockObject $adminDAO,
    array $groupNames = ['sample_group'],
    string $mode = 'monitor-group'
  ): Response {
    MonitorControllerInjector::injectAdminDAO($adminDAO);

    return MonitorController::putCommand(
      RequestCreator::create(
        'PUT',
        '/monitor/command',
        '{"keyword":"pause","timestamp":1597905000,"testIds":' . $testIds . '}'
      )
        ->withAttribute('AuthToken', new AuthToken('monitor_token', 7, 'person', 1, $mode, 'sample_group'))
        ->withAttribute('groupNames', $groupNames),
      ResponseCreator::createEmpty()
    );
  }

  private function postToGroup(string $action, string $groupName, string $testIds): Response {
    return MonitorController::$action(
      RequestCreator::create('POST', "/monitor/group/{$groupName}/tests/x", '{"testIds":' . $testIds . '}')
        ->withAttribute('AuthToken', new AuthToken('monitor_token', 7, 'person', 1, 'monitor-study', 'sample_group'))
        ->withAttribute('groupNames', ['sample_group', 'other_group'])
        ->withAttribute('group_name', $groupName),
      ResponseCreator::createEmpty()
    );
  }

  /**
   * @param array<int, array{workspaceId: int, groupName: ?string}> $affiliations
   */
  private function mockAdminDAO(array $affiliations): AdminDAO|MockObject {
    $adminDAO = $this->createMock('AdminDAO');
    $adminDAO
      ->method('getTestAffiliations')
      ->willReturnCallback(static fn(array $testIds): array => array_intersect_key(
        $affiliations,
        array_flip($testIds)
      ));

    return $adminDAO;
  }

  private function mockTestDAO(): TestDAO|MockObject {
    $testDAO = $this->createMock('TestDAO');
    $testDAO->method('getTestSession')->willReturn(['person_id' => 3, 'laststate' => []]);
    MonitorControllerInjector::injectTestDAO($testDAO);

    return $testDAO;
  }

  function test_putCommand_storesAllTestsOfOneCommandAtOnce(): void {
    $this->broadcastServiceMock->expects('send')->times(1)->andReturn(null);

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OWN_GROUP]);
    $adminDAO
      ->expects($this->once())
      ->method('storeCommand')
      ->with(7, [12, 14], static::isInstanceOf(Command::class))
      ->willReturn(42);

    $response = $this->putCommand('[12,14]', $adminDAO);

    static::assertEquals(201, $response->getStatusCode());
  }

  function test_putCommand_dropsDuplicatedTestIdsAndCastsThem(): void {
    $this->broadcastServiceMock->expects('send')->times(1)->andReturn(null);

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OWN_GROUP]);
    $adminDAO
      ->expects($this->once())
      ->method('storeCommand')
      ->with(7, [12, 14], static::isInstanceOf(Command::class))
      ->willReturn(42);

    $response = $this->putCommand('[12,"12",14]', $adminDAO);

    static::assertEquals(201, $response->getStatusCode());
  }

  function test_putCommand_broadcastsCommandIdAndTestIdsAsJsonArray(): void {
    $message = '';
    $this->broadcastServiceMock
      ->expects('send')
      ->times(1)
      ->andReturnUsing(static function(string $endpoint, string $payload) use (&$message): ?string {
        $message = $payload;
        return null;
      });

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OWN_GROUP]);
    $adminDAO
      ->method('storeCommand')
      ->willReturn(42);

    $this->putCommand('[12,"12",14]', $adminDAO);

    // dropping the duplicate leaves a gap in the keys, and json_encode turns an array with gaps into an
    // object - which the broadcaster rejects as `no testIds given`
    static::assertStringContainsString('"testIds":[12,14]', $message);
    static::assertSame(42, json_decode($message, true)['command']['id']);
  }

  function test_putCommand_storesNothingForAnUnknownTest(): void {
    $this->broadcastServiceMock->expects('send')->never();

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP]);
    $adminDAO
      ->expects($this->never())
      ->method('storeCommand');

    $this->expectException(HttpNotFoundException::class);

    $this->putCommand('[12,14]', $adminDAO);
  }

  function test_putCommand_storesNothingIfOneTestIsInAnotherGroup(): void {
    $this->broadcastServiceMock->expects('send')->never();

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OTHER_GROUP]);
    $adminDAO->expects($this->never())->method('storeCommand');

    $this->expectException(HttpForbiddenException::class);

    $this->putCommand('[12,14]', $adminDAO);
  }

  function test_putCommand_storesNothingForATestInAnotherWorkspace(): void {
    $this->broadcastServiceMock->expects('send')->never();

    // the database does not enforce group names to be unique across workspaces
    $adminDAO = $this->mockAdminDAO([12 => ['workspaceId' => 2, 'groupName' => 'sample_group']]);
    $adminDAO->expects($this->never())->method('storeCommand');

    $this->expectException(HttpForbiddenException::class);

    $this->putCommand('[12]', $adminDAO);
  }

  function test_putCommand_storesNothingForATestWhoseLoginWasRemoved(): void {
    $this->broadcastServiceMock->expects('send')->never();

    $adminDAO = $this->mockAdminDAO([12 => ['workspaceId' => 1, 'groupName' => null]]);
    $adminDAO->expects($this->never())->method('storeCommand');

    $this->expectException(HttpForbiddenException::class);

    $this->putCommand('[12]', $adminDAO);
  }

  function test_putCommand_reachesAllGroupsOfAStudyMonitor(): void {
    $this->broadcastServiceMock->expects('send')->times(1)->andReturn(null);

    $adminDAO = $this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OTHER_GROUP]);
    $adminDAO
      ->expects($this->once())
      ->method('storeCommand')
      ->with(7, [12, 14], static::isInstanceOf(Command::class))
      ->willReturn(42);

    $response = $this->putCommand('[12,14]', $adminDAO, ['sample_group', 'other_group'], 'monitor-study');

    static::assertSame(201, $response->getStatusCode());
  }

  function test_putCommand_storesNothingWithoutTests(): void {
    $this->broadcastServiceMock->expects('send')->times(1)->andReturn(null);

    $adminDAO = $this->mockAdminDAO([]);
    $adminDAO
      ->expects($this->never())
      ->method('storeCommand');

    $response = $this->putCommand('[]', $adminDAO);

    static::assertEquals(201, $response->getStatusCode());
  }

  public static function lockStatusChanges(): array {
    return [
      'lock a running test' => ['lock', 'locked'],
      'unlock a started test' => ['unlock', 'running'],
      'unlock a pending test' => ['unlock', 'pending']
    ];
  }

  #[DataProvider('lockStatusChanges')]
  function test_lockStatusChange_broadcastsPersistedTestState(string $action, string $expectedStatus): void {
    require_once 'test/unit/TestDB.class.php';

    TestDB::setUp();
    $testDAO = new TestDAO();
    $testDAO->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');
    if ($action === 'unlock') {
      $testDAO->_('update tests set locked = true, running = :running where id = 1', [
        ':running' => $expectedStatus === 'pending' ? '0' : '1'
      ]);
    }

    $message = null;
    $this->broadcastServiceMock
      ->expects('sessionChange')
      ->once()
      ->andReturnUsing(static function (SessionChangeMessage $sessionChange) use (&$message): ?string {
        $message = $sessionChange->jsonSerialize();
        return null;
      });

    $groupName = 'sample_group';
    $request = RequestCreator::create('POST', "/monitor/group/{$groupName}/tests/{$action}", '{"testIds":[1]}')
      ->withAttribute('group_name', $groupName)
      ->withAttribute('AuthToken', new AuthToken('monitor_token', 7, 'person', 1, 'monitor-group', $groupName));

    $response = $action === 'lock'
      ? MonitorController::postLock($request, ResponseCreator::createEmpty())
      : MonitorController::postUnlock($request, ResponseCreator::createEmpty());

    static::assertSame(200, $response->getStatusCode());
    $savedState = $testDAO->getTestSession(1)['laststate'];
    static::assertSame(['CURRENT_UNIT_ID' => 'UNIT_1', 'status' => $expectedStatus], $savedState);
    static::assertSame($savedState, $message['testState']);
  }

  function test_postLock_locksTheTestsOfTheGroup(): void {
    $this->broadcastServiceMock->expects('sessionChange')->times(2)->andReturn(null);
    MonitorControllerInjector::injectAdminDAO($this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OWN_GROUP]));

    $testDAO = $this->mockTestDAO();
    $locked = [];
    $testDAO
      ->expects($this->exactly(2))
      ->method('lockTest')
      ->willReturnCallback(static function (int $testId) use (&$locked): array {
        $locked[] = $testId;
        return ['status' => 'locked'];
      });

    $response = $this->postToGroup('postLock', 'sample_group', '[12,14]');

    static::assertSame(200, $response->getStatusCode());
    static::assertSame([12, 14], $locked);
  }

  function test_postLock_locksNothingIfOneTestIsNotInTheGroupOfThePath(): void {
    $this->broadcastServiceMock->expects('sessionChange')->never();
    MonitorControllerInjector::injectAdminDAO($this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OTHER_GROUP]));

    $testDAO = $this->mockTestDAO();
    $testDAO->expects($this->never())->method('lockTest');

    $this->expectException(HttpForbiddenException::class);

    $this->postToGroup('postLock', 'sample_group', '[12,14]');
  }

  function test_postUnlock_unlocksTheTestsOfTheGroup(): void {
    $this->broadcastServiceMock->expects('sessionChange')->times(2)->andReturn(null);
    MonitorControllerInjector::injectAdminDAO($this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OWN_GROUP]));

    $testDAO = $this->mockTestDAO();
    $unlocked = [];
    $testDAO
      ->expects($this->exactly(2))
      ->method('unlockTest')
      ->willReturnCallback(static function (int $testId) use (&$unlocked): array {
        $unlocked[] = $testId;
        return ['status' => 'running'];
      });

    $response = $this->postToGroup('postUnlock', 'sample_group', '[12,14]');

    static::assertSame(200, $response->getStatusCode());
    static::assertSame([12, 14], $unlocked);
  }

  function test_postUnlock_unlocksNothingIfOneTestIsNotInTheGroupOfThePath(): void {
    $this->broadcastServiceMock->expects('sessionChange')->never();
    MonitorControllerInjector::injectAdminDAO($this->mockAdminDAO([12 => self::OWN_GROUP, 14 => self::OTHER_GROUP]));

    $testDAO = $this->mockTestDAO();
    $testDAO->expects($this->never())->method('unlockTest');

    $this->expectException(HttpForbiddenException::class);

    $this->postToGroup('postUnlock', 'sample_group', '[12,14]');
  }
}
