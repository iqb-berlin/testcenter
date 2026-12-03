<?php
declare(strict_types=1);

use PHPUnit\Framework\TestCase;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Slim\Exception\HttpForbiddenException;
use Slim\Exception\HttpNotFoundException;
use Slim\Http\ServerRequest;
use Slim\Interfaces\RouteInterface;
use Slim\Interfaces\RouteParserInterface;
use Slim\Psr7\Factory\ResponseFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Routing\RouteContext;
use Slim\Routing\RoutingResults;

/**
 * @runTestsInSeparateProcesses
 * @preserveGlobalState disabled
 */
class IsGroupMonitorTest extends TestCase {
  function setUp(): void {
    require_once 'test/unit/TestDB.class.php';
    TestDB::setUp();
    (new DAO())->runFile(ROOT_DIR . '/backend/test/unit/testdata.sql');
  }

  /**
   * @param array<string, string> $pathParams
   */
  private function request(string $mode, array $pathParams = [], string $group = 'sample_group'): ServerRequest {
    $route = $this->createMock(RouteInterface::class);
    $route->method('getArguments')->willReturn($pathParams);

    return (new ServerRequest((new ServerRequestFactory())->createServerRequest(
      'GET',
      'https://testcenter.example/monitor/test-sessions'
    )))
      ->withAttribute('AuthToken', new AuthToken('p:token', 1, 'person', 1, $mode, $group))
      ->withAttribute(RouteContext::ROUTE, $route)
      ->withAttribute(RouteContext::ROUTE_PARSER, $this->createMock(RouteParserInterface::class))
      ->withAttribute(RouteContext::ROUTING_RESULTS, $this->createMock(RoutingResults::class));
  }

  private function handler(): RequestHandlerInterface {
    return new class implements RequestHandlerInterface {
      public ?array $groupNames = null;

      public function handle(ServerRequestInterface $request): ResponseInterface {
        $this->groupNames = $request->getAttribute('groupNames');
        return (new ResponseFactory())->createResponse(200);
      }
    };
  }

  public function test_handsItsOwnGroupToAGroupMonitor(): void {
    foreach ([[], ['group_name' => 'sample_group'], ['ws_id' => '1']] as $pathParams) {
      $handler = $this->handler();
      (new IsGroupMonitor())($this->request('monitor-group', $pathParams), $handler);

      static::assertSame(['sample_group'], $handler->groupNames, json_encode($pathParams));
    }
  }

  public function test_rejectsAGroupMonitorAskingForAnotherGroup(): void {
    $handler = $this->handler();

    try {
      (new IsGroupMonitor())($this->request('monitor-group', ['group_name' => 'review_group']), $handler);
      static::fail('was let through');
    } catch (HttpForbiddenException) {
      static::assertNull($handler->groupNames);
    }
  }

  public function test_handsAllMonitorableGroupsOfTheWorkspaceToAStudyMonitor(): void {
    (new DAO())->_("insert into logins (name, password, mode, workspace_id, source, group_name, group_label) values
        ('second_user', 'pw_hash', 'run-trial', 1, 'testdata.sql', 'second_group', 'Second Group'),
        ('reviewer', 'pw_hash', 'run-review', 1, 'testdata.sql', 'review_group', 'Review Group')");

    foreach ([[], ['group_name' => 'second_group']] as $pathParams) {
      $handler = $this->handler();
      (new IsGroupMonitor())($this->request('monitor-study', $pathParams, 'study_group'), $handler);

      static::assertSame(['sample_group', 'second_group'], $handler->groupNames, json_encode($pathParams));
    }
  }

  public function test_rejectsAStudyMonitorAskingForAGroupItDoesNotMonitor(): void {
    $handler = $this->handler();

    try {
      (new IsGroupMonitor())($this->request('monitor-study', ['group_name' => 'review_group']), $handler);
      static::fail('was let through');
    } catch (HttpForbiddenException) {
      static::assertNull($handler->groupNames);
    }
  }

  public function test_rejectsEveryoneWhoIsNotAMonitor(): void {
    foreach (['run-hot-return', 'run-review', 'run-demo'] as $mode) {
      $handler = $this->handler();
      try {
        (new IsGroupMonitor())($this->request($mode), $handler);
        static::fail("`{$mode}` was let through");
      } catch (HttpForbiddenException) {
        static::assertNull($handler->groupNames, $mode);
      }
    }
  }

  public function test_rejectsAnotherWorkspace(): void {
    $handler = $this->handler();

    try {
      (new IsGroupMonitor())($this->request('monitor-study', ['ws_id' => '2']), $handler);
      static::fail('was let through');
    } catch (HttpNotFoundException) {
      static::assertNull($handler->groupNames);
    }
  }
}
