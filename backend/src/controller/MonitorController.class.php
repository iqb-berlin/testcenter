<?php

/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);

// TODO unit tests !

use Slim\Exception\HttpForbiddenException;
use Slim\Exception\HttpNotFoundException;
use Slim\Http\Response;
use Slim\Http\ServerRequest as Request;

class MonitorController extends Controller {
  /**
   * @deprecated
   */
  public static function getGroup(Request $request, Response $response): Response {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $groupName = $request->getAttribute('group_name');

    $group = self::adminDAO()->getGroup($groupName);

    if (!$group) {
      throw new HttpNotFoundException($request, "Group `$groupName` not found.");
    }

    // currently a group-monitor can always only monitor it's own group
    if ($groupName !== $authToken->getGroup()) {
      throw new HttpForbiddenException($request, "Group `$groupName` not allowed.");
    }

    return $response
      ->withHeader("Deprecation", "true")
      ->withJson($group);
  }

  public static function getTestSessions(Request $request, Response $response): Response {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $groupName = $request->getAttribute('group_name');
    $groupNames = $groupName ? [$groupName] : $request->getAttribute('groupNames');

    $sessionChangeMessages = self::adminDAO()->getTestSessions($authToken->getWorkspaceId(), $groupNames);

    $token = BroadcastService::registerChannel('monitor', ["groups" => $groupNames]);

    if ($token !== null) {
      BroadcastService::sessionChanges($sessionChangeMessages->asArray());
      $response = $response->withHeader('SubscribeToken', $token);
    }

    return $response->withJson($sessionChangeMessages->asArray());
  }

  public static function putCommand(Request $request, Response $response): Response {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $personId = $authToken->getId();

    $body = RequestHelper::getFields($request, [
      'keyword' => 'REQUIRED',
      'arguments' => [],
      'timestamp' => 'REQUIRED',
      'testIds' => []
    ]);

    $command = new Command(-1, $body['keyword'], (int) $body['timestamp'], ...$body['arguments']);
    $testIds = self::uniqueTestIds($body['testIds']);

    self::assertTestsAreInGroups($request, $testIds, $request->getAttribute('groupNames'));

    if ($testIds) {
      $command->setId(self::adminDAO()->storeCommand($personId, $testIds, $command));
    }

    BroadcastService::send('command', json_encode([
      'command' => $command,
      'testIds' => $testIds
    ]));

    return $response->withStatus(201);
  }

  public static function postUnlock(Request $request, Response $response): Response {
    $groupName = $request->getAttribute('group_name');
    $testIds = self::uniqueTestIds(RequestHelper::getFieldWithDefault($request, 'testIds', []));

    self::assertTestsAreInGroups($request, $testIds, [$groupName]);

    foreach ($testIds as $testId) {
      $testSession = self::testDAO()->getTestSession($testId);

      $testState = self::testDAO()->unlockTest($testId);

      BroadcastService::sessionChange(
        SessionChangeMessage::testState(
          $groupName,
          (int) $testSession['person_id'],
          $testId,
          $testState
        )
      );
    }

    return $response->withStatus(200);
  }

  public static function postLock(Request $request, Response $response): Response {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');

    $groupName = $request->getAttribute('group_name');
    $testIds = self::uniqueTestIds(RequestHelper::getFieldWithDefault($request, 'testIds', []));

    self::assertTestsAreInGroups($request, $testIds, [$groupName]);

    foreach ($testIds as $testId) {
      $testSession = self::testDAO()->getTestSession($testId);

      $testState = self::testDAO()->lockTest($testId);

      self::testDAO()->addTestLogs([new TestLog($testId, 'locked by monitor', 0, (string) $authToken->getId())]);
      BroadcastService::sessionChange(
        SessionChangeMessage::testState(
          $groupName,
          (int) $testSession['person_id'],
          $testId,
          $testState
        )
      );
    }

    return $response->withStatus(200);
  }

  /**
   * @return int[]
   */
  private static function uniqueTestIds(array $testIds): array {
    return array_values(array_unique(array_map('intval', $testIds)));
  }

  /**
   * @param int[] $testIds
   * @param string[] $groupNames
   */
  private static function assertTestsAreInGroups(Request $request, array $testIds, array $groupNames): void {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $affiliations = self::adminDAO()->getTestAffiliations($testIds);

    foreach ($testIds as $testId) {
      if (!array_key_exists($testId, $affiliations)) {
        throw new HttpNotFoundException($request, "Test `{$testId}` not found.");
      }

      if (
        $affiliations[$testId]['workspaceId'] !== $authToken->getWorkspaceId() or
        !in_array($affiliations[$testId]['groupName'], $groupNames, true)
      ) {
        throw new HttpForbiddenException($request, "Access denied for test `{$testId}`.");
      }
    }
  }

  public static function getProfile(Request $request, Response $response): Response {
    $authToken = $request->getAttribute('AuthToken');
    /** @var $authToken AuthToken */

    $profileId = $groupName = $request->getAttribute('profile_id');
    $session = self::sessionDAO()->getPersonSessionByToken($authToken->getToken());
    $profiles = $session->getLoginSession()->getLogin()->getProfiles();
    foreach ($profiles as $profile) {
      if ($profile['id'] == $profileId) {
        return $response->withJson((object) $profile);
      }
    }
    throw new HttpNotFoundException($request, "Profile not found `$profileId`");
  }
}
